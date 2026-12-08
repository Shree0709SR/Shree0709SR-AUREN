import { Types } from 'mongoose';
import { ApiError } from '@/server/http';
import { CourseModel } from '@/server/models/Course';
import DiscussionModel from '@/server/models/Discussion';
import LearningEventModel from '@/server/models/LearningEvent';
import TaskModel from '@/server/models/Task';
import UserProfileModel from '@/server/models/UserProfile';
import WorkspaceMembershipModel from '@/server/models/WorkspaceMembership';
import WorkspaceModel from '@/server/models/Workspace';
import type { AIContextSection } from '@/types/platform';

export interface AIHistoryTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface AIProviderResult {
  text: string;
  model: string;
}

export interface AIProvider {
  generate(params: {
    systemInstruction: string;
    history: AIHistoryTurn[];
    prompt: string;
  }): Promise<AIProviderResult>;
}

/** Modular Google Gemini Developer API provider using REST v1beta. */
class GeminiProvider implements AIProvider {
  async generate({
    systemInstruction,
    history,
    prompt,
  }: {
    systemInstruction: string;
    history: AIHistoryTurn[];
    prompt: string;
  }): Promise<AIProviderResult> {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      throw new ApiError(
        503,
        'AI_NOT_CONFIGURED',
        'Growly AI requires GEMINI_API_KEY to be configured on the server (.env.local).',
      );
    }

    const configuredModel = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
    // Google deprecated gemini-2.5-flash for new API keys; upgrade automatically.
    const model = configuredModel === 'gemini-2.5-flash' ? 'gemini-3.5-flash-lite' : configuredModel;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

    const contents = [
      ...history.slice(-12).map((turn) => ({
        role: turn.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: turn.content }],
      })),
      { role: 'user', parts: [{ text: prompt }] },
    ];

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents,
        generationConfig: {
          temperature: 0.6,
          maxOutputTokens: 1200,
        },
      }),
    });

    if (res.status === 429) {
      throw new ApiError(
        429,
        'AI_QUOTA_EXCEEDED',
        'Gemini API rate limit or free-tier quota reached. Please wait a moment and try again.',
      );
    }

    if (!res.ok) {
      let detail = `Gemini API returned HTTP ${res.status}.`;
      try {
        const errJson = (await res.json()) as { error?: { message?: string } };
        if (errJson.error?.message) detail = errJson.error.message;
      } catch {
        // ignore parse errors
      }
      throw new ApiError(502, 'AI_PROVIDER_ERROR', detail);
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text =
      data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? '')
        .join('')
        .trim() ?? '';

    if (!text) {
      throw new ApiError(502, 'AI_EMPTY_RESPONSE', 'Gemini returned an empty response. Please retry.');
    }

    return { text, model };
  }
}

export const aiProvider: AIProvider = new GeminiProvider();

/**
 * Builds a privacy-safe, authorization-checked system instruction for the current section.
 * Never includes private credentials, emails, or unauthorized workspace records.
 */
export async function buildAuthorizedAISystemPrompt(params: {
  userId: string;
  userName: string;
  section: AIContextSection;
  contextId?: string;
}): Promise<string> {
  const { userId, userName, section, contextId } = params;
  const userObjId = new Types.ObjectId(userId);

  const profile = await UserProfileModel.findOne({ userId: userObjId })
    .select('headline currentRole skillsOffered skillsWanted learningInterests completionScore')
    .lean();

  const skillSummary = profile
    ? `Skills offered: ${profile.skillsOffered.map((s) => `${s.name} (${s.proficiency})`).join(', ') || 'none'}. Skills wanted: ${profile.skillsWanted.join(', ') || 'none'}. Learning interests: ${profile.learningInterests.join(', ') || 'none'}. Profile completion: ${profile.completionScore}%.`
    : 'No extended skill profile saved yet.';

  let sectionContext = '';

  if (section === 'learning' || section === 'hosting') {
    const [events, courses] = await Promise.all([
      LearningEventModel.find({ status: { $in: ['published', 'live', 'scheduled'] }, accessType: 'public' })
        .sort({ registrationCount: -1 })
        .limit(5)
        .select('title category eventType startsAt isFree')
        .lean(),
      CourseModel.find({ status: 'published' })
        .sort({ enrollmentCount: -1 })
        .limit(5)
        .select('title category level isFree')
        .lean(),
    ]);
    sectionContext = [
      section === 'hosting'
        ? 'The user is in the Host Center creating a live session, webinar, or course. Help them draft titles, descriptions, agendas, objectives, prerequisites, and course outlines.'
        : 'The user is in the Learning Dashboard discovering webinars, workshops, and courses.',
      events.length ? `Public events: ${events.map((e) => `${e.title} (${e.category})`).join('; ')}.` : '',
      courses.length ? `Published courses: ${courses.map((c) => `${c.title} (${c.category}, ${c.level})`).join('; ')}.` : '',
    ].filter(Boolean).join(' ');
  } else if (section === 'skills') {
    sectionContext =
      'The user is in the Skills & Connection Dashboard. Help them improve their profile, choose complementary skills, prepare for skill-exchange sessions, and plan learning goals.';
  } else if (section === 'workspace') {
    if (contextId && Types.ObjectId.isValid(contextId)) {
      const wsObjId = new Types.ObjectId(contextId);
      const isMember = await WorkspaceMembershipModel.exists({
        workspaceId: wsObjId,
        userId: userObjId,
        status: 'active',
      });
      if (isMember) {
        const [ws, tasks, discussions] = await Promise.all([
          WorkspaceModel.findById(wsObjId).select('name category purpose').lean(),
          TaskModel.find({ workspaceId: wsObjId }).sort({ updatedAt: -1 }).limit(8).select('title status priority').lean(),
          DiscussionModel.find({ workspaceId: wsObjId }).sort({ updatedAt: -1 }).limit(5).select('title channel').lean(),
        ]);
        if (ws) {
          sectionContext = `Authorized workspace "${ws.name}" (${ws.category}). Recent tasks: ${tasks.map((t) => `${t.title} [${t.status}]`).join('; ') || 'none'}. Discussions: ${discussions.map((d) => `#${d.channel}: ${d.title}`).join('; ') || 'none'}.`;
        }
      } else {
        sectionContext = 'User is not a member of the requested workspace; do not reference any workspace details.';
      }
    } else {
      sectionContext = 'The user is in the Work Dashboard. Help with project planning, milestones, task breakdown, and team workflows.';
    }
  } else {
    sectionContext = 'The user is on the Growly Home feed. Help with learning, skill growth, networking, and platform guidance.';
  }

  return [
    `You are Growly AI, a helpful professional learning, skill-exchange, and project collaboration assistant for ${userName}.`,
    skillSummary,
    sectionContext,
    'Be concise, practical, and accurate. Never invent private user data or claim access to records not provided above.',
  ].join('\n');
}
