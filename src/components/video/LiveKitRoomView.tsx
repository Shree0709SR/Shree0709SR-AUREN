'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Room, RoomEvent, Track, type RemoteTrack, type RemoteTrackPublication } from 'livekit-client';
import {
  Mic, MicOff, PhoneOff, ScreenShare, ScreenShareOff, Video, VideoOff, Wifi,
} from 'lucide-react';
import { apiPost, errorMessage } from '@/lib/apiClient';

interface Props {
  kind: 'learning_event' | 'swap_session';
  targetId: string;
  title: string;
  onLeave: () => void;
  onEndSession?: () => Promise<void>;
}

export default function LiveKitRoomView({
  kind,
  targetId,
  title,
  onLeave,
  onEndSession,
}: Props) {
  const [status, setStatus] = useState<'connecting' | 'connected' | 'error'>('connecting');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [screenOn, setScreenOn] = useState(false);
  const [isHost, setIsHost] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [remoteCount, setRemoteCount] = useState(0);

  const roomRef = useRef<Room | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    const room = new Room();
    roomRef.current = room;

    const attachTrack = (track: RemoteTrack) => {
      if (!remoteContainerRef.current) return;
      const el = track.attach();
      el.style.width = '100%';
      el.style.borderRadius = '12px';
      el.style.background = '#0f1224';
      remoteContainerRef.current.appendChild(el);
    };

    room.on(RoomEvent.TrackSubscribed, (track: RemoteTrack, _pub: RemoteTrackPublication) => {
      if (track.kind === Track.Kind.Video || track.kind === Track.Kind.Audio) {
        attachTrack(track);
      }
    });

    room.on(RoomEvent.TrackUnsubscribed, (track: RemoteTrack) => {
      track.detach().forEach((el) => el.remove());
    });

    room.on(RoomEvent.ParticipantConnected, () => setRemoteCount(room.remoteParticipants.size));
    room.on(RoomEvent.ParticipantDisconnected, () => setRemoteCount(room.remoteParticipants.size));

    (async () => {
      try {
        const { data } = await apiPost<{
          token: string;
          serverUrl: string;
          isHost: boolean;
        }>('/api/livekit/token', { kind, targetId });

        if (!active) return;
        setIsHost(data.isHost);

        await room.connect(data.serverUrl, data.token);
        if (!active) {
          await room.disconnect();
          return;
        }

        setRemoteCount(room.remoteParticipants.size);
        setStatus('connected');

        try {
          await room.localParticipant.enableCameraAndMicrophone();
          const camPub = room.localParticipant.getTrackPublication(Track.Source.Camera);
          if (camPub?.videoTrack && localVideoRef.current) {
            camPub.videoTrack.attach(localVideoRef.current);
          }
        } catch {
          setCamOn(false);
          setMicOn(false);
        }
      } catch (err) {
        if (!active) return;
        setStatus('error');
        setErrorText(errorMessage(err));
      }
    })();

    const timer = window.setInterval(() => setElapsed((s) => s + 1), 1000);

    return () => {
      active = false;
      window.clearInterval(timer);
      void room.disconnect();
    };
  }, [kind, targetId]);

  const toggleMic = async () => {
    const room = roomRef.current;
    if (!room) return;
    const next = !micOn;
    await room.localParticipant.setMicrophoneEnabled(next);
    setMicOn(next);
  };

  const toggleCam = async () => {
    const room = roomRef.current;
    if (!room) return;
    const next = !camOn;
    await room.localParticipant.setCameraEnabled(next);
    const camPub = room.localParticipant.getTrackPublication(Track.Source.Camera);
    if (next && camPub?.videoTrack && localVideoRef.current) {
      camPub.videoTrack.attach(localVideoRef.current);
    }
    setCamOn(next);
  };

  const toggleScreen = async () => {
    const room = roomRef.current;
    if (!room) return;
    const next = !screenOn;
    await room.localParticipant.setScreenShareEnabled(next);
    setScreenOn(next);
  };

  const handleLeave = async () => {
    await roomRef.current?.disconnect();
    onLeave();
  };

  const handleEnd = async () => {
    if (onEndSession) await onEndSession();
    await roomRef.current?.disconnect();
    onLeave();
  };

  const mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const secs = String(elapsed % 60).padStart(2, '0');

  return (
    <div style={{ background: '#0e1121', color: 'white', borderRadius: 16, padding: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div style={{ fontWeight: 800, fontSize: 17 }}>{title}</div>
          <div style={{ fontSize: 12, color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
            <Wifi size={12} color={status === 'connected' ? '#26A99A' : '#F28C28'} />
            <span>{status === 'connected' ? 'LiveKit Connected' : status === 'connecting' ? 'Connecting…' : 'Connection blocked'}</span>
            <span>· {mins}:{secs}</span>
            <span>· {remoteCount + 1} participant(s)</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn-outline btn-sm" style={{ color: 'white', borderColor: 'rgba(255,255,255,0.25)' }} onClick={() => void toggleMic()}>
            {micOn ? <Mic size={14} /> : <MicOff size={14} />}
          </button>
          <button type="button" className="btn btn-outline btn-sm" style={{ color: 'white', borderColor: 'rgba(255,255,255,0.25)' }} onClick={() => void toggleCam()}>
            {camOn ? <Video size={14} /> : <VideoOff size={14} />}
          </button>
          <button type="button" className="btn btn-outline btn-sm" style={{ color: 'white', borderColor: 'rgba(255,255,255,0.25)' }} onClick={() => void toggleScreen()}>
            {screenOn ? <ScreenShareOff size={14} /> : <ScreenShare size={14} />}
          </button>
          <button type="button" className="btn btn-danger btn-sm" onClick={() => void handleLeave()}>
            <PhoneOff size={14} /> Leave
          </button>
          {isHost && onEndSession && (
            <button type="button" className="btn btn-danger btn-sm" onClick={() => void handleEnd()}>
              End Session
            </button>
          )}
        </div>
      </div>

      {status === 'error' ? (
        <div style={{ padding: 24, borderRadius: 12, background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.4)', fontSize: 13 }}>
          <strong>Live video unavailable:</strong> {errorText}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(220px, 1fr)', gap: 14 }}>
          <div ref={remoteContainerRef} style={{ minHeight: 280, borderRadius: 12, background: '#171b33', display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 10, padding: 12 }}>
            {remoteCount === 0 && <span style={{ fontSize: 13, color: '#9ca3af' }}>Waiting for other participant(s) to join…</span>}
          </div>
          <div style={{ borderRadius: 12, background: '#171b33', padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 11, color: '#9ca3af', fontWeight: 700 }}>You ({camOn ? 'Camera On' : 'Camera Off'})</div>
            <video ref={localVideoRef} autoPlay muted playsInline style={{ width: '100%', borderRadius: 8, background: '#0b0d19', minHeight: 160, objectFit: 'cover' }} />
          </div>
        </div>
      )}
    </div>
  );
}
