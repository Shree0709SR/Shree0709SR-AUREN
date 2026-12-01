'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown, ArrowUp, Calendar, CheckCircle2, Circle, Edit2, Plus, Trash2,
} from 'lucide-react';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Modal from '@/components/ui/Modal';
import { apiDelete, apiFetch, apiPatch, apiPost, errorMessage } from '@/lib/apiClient';
import { formatDate, priorityColor, stageStatusColor, stageStatusLabel } from '@/lib/format';
import {
  PRIORITIES, PROJECT_STATUSES, STAGE_STATUSES,
  type MembershipDTO, type Priority, type ProjectDTO, type ProjectStatus,
  type StageDTO, type StageStatus,
} from '@/types/work';

interface Props {
  workspaceId: string;
  projects: ProjectDTO[];
  members: MembershipDTO[];
  canManageProjects: boolean;
  onRefresh: () => Promise<void>;
  onNotice: (type: 'success' | 'error', message: string) => void;
}

const projectStatusLabel: Record<ProjectStatus, string> = {
  planning: 'Planning',
  in_progress: 'In Progress',
  on_hold: 'On Hold',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export default function WorkspaceProjectsTab({
  workspaceId,
  projects,
  members,
  canManageProjects,
  onRefresh,
  onNotice,
}: Props) {
  const [selectedProjectId, setSelectedProjectId] = useState<string>(projects[0]?.id ?? '');
  const [stages, setStages] = useState<StageDTO[]>([]);
  const [stagesLoading, setStagesLoading] = useState(false);

  const [showProjectModal, setShowProjectModal] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectDTO | null>(null);
  const [savingProject, setSavingProject] = useState(false);
  const [projectForm, setProjectForm] = useState<{
    title: string;
    description: string;
    category: string;
    startDate: string;
    deadline: string;
    priority: Priority;
    status: ProjectStatus;
    managerId: string;
    memberIds: string[];
  }>({
    title: '',
    description: '',
    category: 'product',
    startDate: '',
    deadline: '',
    priority: 'medium',
    status: 'planning',
    managerId: members[0]?.user.id ?? '',
    memberIds: [],
  });

  const [showStageModal, setShowStageModal] = useState(false);
  const [editingStage, setEditingStage] = useState<StageDTO | null>(null);
  const [savingStage, setSavingStage] = useState(false);
  const [stageForm, setStageForm] = useState<{
    title: string;
    description: string;
    deadline: string;
    assigneeId: string;
    status: StageStatus;
  }>({
    title: '',
    description: '',
    deadline: '',
    assigneeId: '',
    status: 'pending',
  });

  const [deleteProject, setDeleteProject] = useState<ProjectDTO | null>(null);
  const [deleteStage, setDeleteStage] = useState<StageDTO | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!selectedProjectId && projects[0]) {
      setSelectedProjectId(projects[0].id);
    } else if (selectedProjectId && !projects.some((p) => p.id === selectedProjectId)) {
      setSelectedProjectId(projects[0]?.id ?? '');
    }
  }, [projects, selectedProjectId]);

  const loadStages = useCallback(async (projectId: string) => {
    if (!projectId) {
      setStages([]);
      return;
    }
    setStagesLoading(true);
    try {
      const { data } = await apiFetch<{ items: StageDTO[] }>(`/api/projects/${projectId}/stages`);
      setStages(data.items);
    } catch (err) {
      onNotice('error', errorMessage(err));
    } finally {
      setStagesLoading(false);
    }
  }, [onNotice]);

  useEffect(() => {
    void loadStages(selectedProjectId);
  }, [selectedProjectId, loadStages]);

  const openCreateProject = () => {
    setEditingProject(null);
    setProjectForm({
      title: '',
      description: '',
      category: 'product',
      startDate: '',
      deadline: '',
      priority: 'medium',
      status: 'planning',
      managerId: members[0]?.user.id ?? '',
      memberIds: members.map((m) => m.user.id),
    });
    setShowProjectModal(true);
  };

  const openEditProject = (proj: ProjectDTO) => {
    setEditingProject(proj);
    setProjectForm({
      title: proj.title,
      description: proj.description,
      category: proj.category,
      startDate: proj.startDate ? proj.startDate.slice(0, 10) : '',
      deadline: proj.deadline ? proj.deadline.slice(0, 10) : '',
      priority: proj.priority,
      status: proj.status,
      managerId: proj.manager?.id ?? members[0]?.user.id ?? '',
      memberIds: proj.members.map((m) => m.id),
    });
    setShowProjectModal(true);
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProject(true);
    try {
      const payload = {
        title: projectForm.title.trim(),
        description: projectForm.description.trim(),
        category: projectForm.category.trim() || 'general',
        startDate: projectForm.startDate || undefined,
        deadline: projectForm.deadline || undefined,
        priority: projectForm.priority,
        status: projectForm.status,
        managerId: projectForm.managerId || undefined,
        memberIds: projectForm.memberIds,
      };
      if (editingProject) {
        await apiPatch(`/api/projects/${editingProject.id}`, payload);
        onNotice('success', `Updated project "${payload.title}".`);
      } else {
        const { data } = await apiPost<{ project: ProjectDTO }>(`/api/workspaces/${workspaceId}/projects`, payload);
        setSelectedProjectId(data.project.id);
        onNotice('success', `Created project "${data.project.title}".`);
      }
      setShowProjectModal(false);
      await onRefresh();
    } catch (err) {
      onNotice('error', errorMessage(err));
    } finally {
      setSavingProject(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!deleteProject) return;
    setDeleting(true);
    try {
      await apiDelete(`/api/projects/${deleteProject.id}`);
      onNotice('success', `Deleted project "${deleteProject.title}".`);
      setDeleteProject(null);
      await onRefresh();
    } catch (err) {
      onNotice('error', errorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const openCreateStage = () => {
    setEditingStage(null);
    setStageForm({ title: '', description: '', deadline: '', assigneeId: '', status: 'pending' });
    setShowStageModal(true);
  };

  const openEditStage = (stage: StageDTO) => {
    setEditingStage(stage);
    setStageForm({
      title: stage.title,
      description: stage.description,
      deadline: stage.deadline ? stage.deadline.slice(0, 10) : '',
      assigneeId: stage.assignee?.id ?? '',
      status: stage.status,
    });
    setShowStageModal(true);
  };

  const handleSaveStage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId) return;
    setSavingStage(true);
    try {
      const payload = {
        title: stageForm.title.trim(),
        description: stageForm.description.trim(),
        deadline: stageForm.deadline || undefined,
        assigneeId: stageForm.assigneeId || undefined,
        status: stageForm.status,
      };
      if (editingStage) {
        await apiPatch(`/api/stages/${editingStage.id}`, payload);
        onNotice('success', 'Milestone updated.');
      } else {
        await apiPost(`/api/projects/${selectedProjectId}/stages`, payload);
        onNotice('success', 'Milestone added.');
      }
      setShowStageModal(false);
      await loadStages(selectedProjectId);
    } catch (err) {
      onNotice('error', errorMessage(err));
    } finally {
      setSavingStage(false);
    }
  };

  const handleStageStatus = async (stage: StageDTO, status: StageStatus) => {
    try {
      await apiPatch(`/api/stages/${stage.id}`, { status });
      await loadStages(selectedProjectId);
    } catch (err) {
      onNotice('error', errorMessage(err));
    }
  };

  const handleMoveStage = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= stages.length) return;
    const next = [...stages];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setStages(next);
    try {
      await apiPatch(`/api/projects/${selectedProjectId}/stages/reorder`, {
        stages: next.map((s, idx) => ({ id: s.id, order: idx })),
      });
    } catch (err) {
      onNotice('error', errorMessage(err));
      await loadStages(selectedProjectId);
    }
  };

  const handleDeleteStage = async () => {
    if (!deleteStage) return;
    setDeleting(true);
    try {
      await apiDelete(`/api/stages/${deleteStage.id}`);
      setDeleteStage(null);
      onNotice('success', 'Milestone removed.');
      await loadStages(selectedProjectId);
    } catch (err) {
      onNotice('error', errorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const activeProject = projects.find((p) => p.id === selectedProjectId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 800 }}>Projects ({projects.length})</h2>
          <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>Create projects, assign teams, and track milestone stages.</p>
        </div>
        {canManageProjects && (
          <button type="button" className="btn btn-primary btn-sm" onClick={openCreateProject}>
            <Plus size={14} /> New Project
          </button>
        )}
      </div>

      {projects.length === 0 ? (
        <div className="card" style={{ padding: 48, textAlign: 'center' }}>
          <h3 style={{ fontWeight: 700, marginBottom: 6 }}>No projects yet</h3>
          <p style={{ fontSize: 13, color: 'var(--color-text-muted)', marginBottom: 16 }}>
            Create the first project in this workspace to start adding stages and tasks.
          </p>
          {canManageProjects && (
            <button type="button" className="btn btn-primary btn-sm" onClick={openCreateProject}>
              <Plus size={14} /> Create Project
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
          {projects.map((proj) => {
            const isSelected = proj.id === selectedProjectId;
            return (
              <div
                key={proj.id}
                className="card card-hoverable"
                onClick={() => setSelectedProjectId(proj.id)}
                style={{
                  padding: 18,
                  cursor: 'pointer',
                  borderColor: isSelected ? 'var(--color-primary)' : undefined,
                  borderWidth: isSelected ? 2 : 1,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span className="badge badge-neutral">{projectStatusLabel[proj.status]}</span>
                  <span className="chip" style={{ fontSize: 10, borderColor: priorityColor[proj.priority], color: priorityColor[proj.priority] }}>
                    {proj.priority}
                  </span>
                </div>
                <h3 style={{ fontSize: 16, fontWeight: 800, marginTop: 10 }}>{proj.title}</h3>
                <p style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 4, lineHeight: 1.5 }}>
                  {proj.description}
                </p>
                <div style={{ marginTop: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                    <span style={{ color: 'var(--color-text-muted)' }}>{proj.completedTaskCount}/{proj.taskCount} tasks done</span>
                    <strong style={{ color: 'var(--color-teal)' }}>{proj.progress}%</strong>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill progress-teal" style={{ width: `${proj.progress}%` }} />
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, fontSize: 11, color: 'var(--color-text-muted)' }}>
                  <span>Lead: {proj.manager?.name ?? '—'}</span>
                  <span><Calendar size={11} /> {formatDate(proj.deadline)}</span>
                </div>
                {canManageProjects && (
                  <div style={{ display: 'flex', gap: 8, marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--color-border)' }} onClick={(e) => e.stopPropagation()}>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => openEditProject(proj)}>
                      <Edit2 size={12} /> Edit
                    </button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleteProject(proj)}>
                      <Trash2 size={12} /> Delete
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Stages / Milestones for selected project */}
      {activeProject && (
        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 800 }}>Stages & Milestones — {activeProject.title}</h3>
              <p style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
                {stages.filter((s) => s.status === 'completed').length} of {stages.length} stages completed
              </p>
            </div>
            {canManageProjects && (
              <button type="button" className="btn btn-outline btn-sm" onClick={openCreateStage}>
                <Plus size={14} /> Add Stage
              </button>
            )}
          </div>

          {stagesLoading ? (
            <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>Loading stages…</p>
          ) : stages.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>No milestone stages defined for this project yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {stages.map((st, idx) => (
                <div key={st.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, borderRadius: 10, background: 'var(--color-bg-secondary)', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    disabled={!canManageProjects}
                    onClick={() => void handleStageStatus(st, st.status === 'completed' ? 'in_progress' : 'completed')}
                    style={{ background: 'none', border: 'none', cursor: canManageProjects ? 'pointer' : 'default', color: stageStatusColor[st.status], display: 'flex' }}
                    title="Toggle completion"
                  >
                    {st.status === 'completed' ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                  </button>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{idx + 1}. {st.title}</div>
                    {st.description && <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>{st.description}</div>}
                    <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginTop: 4 }}>
                      {stageStatusLabel[st.status]} · {st.deadline ? `Due ${formatDate(st.deadline)}` : 'No deadline'} {st.assignee ? `· ${st.assignee.name}` : ''}
                    </div>
                  </div>
                  {canManageProjects && (
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="btn btn-ghost btn-sm" disabled={idx === 0} onClick={() => void handleMoveStage(idx, -1)} title="Move up">
                        <ArrowUp size={13} />
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" disabled={idx === stages.length - 1} onClick={() => void handleMoveStage(idx, 1)} title="Move down">
                        <ArrowDown size={13} />
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEditStage(st)} title="Edit stage">
                        <Edit2 size={13} />
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--color-red)' }} onClick={() => setDeleteStage(st)} title="Delete stage">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create/Edit Project Modal */}
      <Modal
        open={showProjectModal}
        title={editingProject ? 'Edit Project' : 'Create Project'}
        onClose={() => setShowProjectModal(false)}
      >
        <form onSubmit={handleSaveProject} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="form-group">
            <label className="form-label">Project Title *</label>
            <input type="text" required minLength={2} className="form-input" value={projectForm.title} onChange={(e) => setProjectForm((f) => ({ ...f, title: e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea rows={3} className="form-input" value={projectForm.description} onChange={(e) => setProjectForm((f) => ({ ...f, description: e.target.value }))} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="form-group">
              <label className="form-label">Category</label>
              <input type="text" className="form-input" value={projectForm.category} onChange={(e) => setProjectForm((f) => ({ ...f, category: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Project Manager</label>
              <select className="form-input" value={projectForm.managerId} onChange={(e) => setProjectForm((f) => ({ ...f, managerId: e.target.value }))}>
                {members.map((m) => <option key={m.user.id} value={m.user.id}>{m.user.name}</option>)}
              </select>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="form-group">
              <label className="form-label">Start Date</label>
              <input type="date" className="form-input" value={projectForm.startDate} onChange={(e) => setProjectForm((f) => ({ ...f, startDate: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Deadline</label>
              <input type="date" className="form-input" value={projectForm.deadline} onChange={(e) => setProjectForm((f) => ({ ...f, deadline: e.target.value }))} />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select className="form-input" value={projectForm.priority} onChange={(e) => setProjectForm((f) => ({ ...f, priority: e.target.value as Priority }))}>
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-input" value={projectForm.status} onChange={(e) => setProjectForm((f) => ({ ...f, status: e.target.value as ProjectStatus }))}>
                {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{projectStatusLabel[s]}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Project Members</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {members.map((m) => {
                const checked = projectForm.memberIds.includes(m.user.id);
                return (
                  <label key={m.user.id} className="chip" style={{ cursor: 'pointer', background: checked ? 'var(--color-primary-subtle)' : undefined }}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        setProjectForm((f) => ({
                          ...f,
                          memberIds: e.target.checked
                            ? [...f.memberIds, m.user.id]
                            : f.memberIds.filter((id) => id !== m.user.id),
                        }));
                      }}
                      style={{ marginRight: 6 }}
                    />
                    {m.user.name}
                  </label>
                );
              })}
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowProjectModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={savingProject}>
              {savingProject ? 'Saving…' : editingProject ? 'Save Changes' : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Create/Edit Stage Modal */}
      <Modal
        open={showStageModal}
        title={editingStage ? 'Edit Stage' : 'Add Milestone Stage'}
        onClose={() => setShowStageModal(false)}
      >
        <form onSubmit={handleSaveStage} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="form-group">
            <label className="form-label">Stage Title *</label>
            <input type="text" required minLength={2} className="form-input" value={stageForm.title} onChange={(e) => setStageForm((f) => ({ ...f, title: e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea rows={2} className="form-input" value={stageForm.description} onChange={(e) => setStageForm((f) => ({ ...f, description: e.target.value }))} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="form-group">
              <label className="form-label">Deadline</label>
              <input type="date" className="form-input" value={stageForm.deadline} onChange={(e) => setStageForm((f) => ({ ...f, deadline: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Responsible Member</label>
              <select className="form-input" value={stageForm.assigneeId} onChange={(e) => setStageForm((f) => ({ ...f, assigneeId: e.target.value }))}>
                <option value="">Unassigned</option>
                {members.map((m) => <option key={m.user.id} value={m.user.id}>{m.user.name}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select className="form-input" value={stageForm.status} onChange={(e) => setStageForm((f) => ({ ...f, status: e.target.value as StageStatus }))}>
              {STAGE_STATUSES.map((s) => <option key={s} value={s}>{stageStatusLabel[s]}</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowStageModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={savingStage}>
              {savingStage ? 'Saving…' : 'Save Stage'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteProject)}
        title="Delete Project"
        message={`Delete "${deleteProject?.title}" and all its tasks and milestones?`}
        confirmLabel="Delete Project"
        danger
        busy={deleting}
        onCancel={() => setDeleteProject(null)}
        onConfirm={() => void handleDeleteProject()}
      />
      <ConfirmDialog
        open={Boolean(deleteStage)}
        title="Remove Milestone Stage"
        message={`Remove stage "${deleteStage?.title}"?`}
        confirmLabel="Remove Stage"
        danger
        busy={deleting}
        onCancel={() => setDeleteStage(null)}
        onConfirm={() => void handleDeleteStage()}
      />
    </div>
  );
}
