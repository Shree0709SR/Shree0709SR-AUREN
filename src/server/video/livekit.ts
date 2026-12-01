import { AccessToken } from 'livekit-server-sdk';
import { ApiError } from '@/server/http';

export async function mintLiveKitToken(params: {
  roomName: string;
  participantIdentity: string;
  participantName: string;
  canPublish: boolean;
  canPublishData: boolean;
  isHost: boolean;
}): Promise<{ token: string; serverUrl: string }> {
  const apiKey = process.env.LIVEKIT_API_KEY?.trim();
  const apiSecret = process.env.LIVEKIT_API_SECRET?.trim();
  const serverUrl = process.env.LIVEKIT_URL?.trim();

  if (!apiKey || !apiSecret || !serverUrl) {
    throw new ApiError(
      503,
      'LIVEKIT_NOT_CONFIGURED',
      'Live video requires LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET in .env.local.',
    );
  }

  const at = new AccessToken(apiKey, apiSecret, {
    identity: params.participantIdentity,
    name: params.participantName,
    ttl: '2h',
  });

  at.addGrant({
    roomJoin: true,
    room: params.roomName,
    canPublish: params.canPublish,
    canSubscribe: true,
    canPublishData: params.canPublishData,
    roomAdmin: params.isHost,
  });

  const token = await at.toJwt();
  return { token, serverUrl };
}
