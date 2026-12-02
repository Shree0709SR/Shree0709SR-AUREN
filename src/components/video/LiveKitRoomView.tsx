'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Room, RoomEvent, Track, type RemoteTrack } from 'livekit-client';
import {
  AlertTriangle, Mic, MicOff, PhoneOff, Play, ScreenShare, ScreenShareOff, Video, VideoOff, Wifi,
} from 'lucide-react';
import { apiPost, extractErrorMessage } from '@/lib/apiClient';

interface Props {
  kind: 'learning_event' | 'swap_session';
  targetId: string;
  title: string;
  isDemo?: boolean;
  onLeave: () => void;
  onEndSession?: () => Promise<void>;
}

export default function LiveKitRoomView({
  kind,
  targetId,
  title,
  isDemo = false,
  onLeave,
  onEndSession,
}: Props) {
  const [phase, setPhase] = useState<'lobby' | 'room'>('lobby');
  const [status, setStatus] = useState<'idle' | 'connecting' | 'connected' | 'error'>('idle');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [deviceStatus, setDeviceStatus] = useState<string>('Checking camera and microphone permissions…');
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [screenOn, setScreenOn] = useState(false);
  const [isHost, setIsHost] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [remoteCount, setRemoteCount] = useState(0);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedVideoId, setSelectedVideoId] = useState('');
  const [selectedAudioId, setSelectedAudioId] = useState('');

  const previewStreamRef = useRef<MediaStream | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const roomRef = useRef<Room | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteContainerRef = useRef<HTMLDivElement | null>(null);

  const stopPreviewStream = useCallback(() => {
    if (previewStreamRef.current) {
      previewStreamRef.current.getTracks().forEach((t) => t.stop());
      previewStreamRef.current = null;
    }
  }, []);

  const initDevicePreview = useCallback(async (videoId?: string, audioId?: string) => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setDeviceStatus('Camera/microphone access requires a modern browser on HTTPS or localhost.');
      setCamOn(false);
      setMicOn(false);
      return;
    }

    stopPreviewStream();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: videoId ? { deviceId: { exact: videoId } } : true,
        audio: audioId ? { deviceId: { exact: audioId } } : true,
      });
      previewStreamRef.current = stream;
      if (previewVideoRef.current) {
        previewVideoRef.current.srcObject = stream;
      }
      setCamOn(stream.getVideoTracks().length > 0);
      setMicOn(stream.getAudioTracks().length > 0);
      setDeviceStatus('Camera and microphone ready.');

      const devs = await navigator.mediaDevices.enumerateDevices();
      const vids = devs.filter((d) => d.kind === 'videoinput');
      const auds = devs.filter((d) => d.kind === 'audioinput');
      setVideoDevices(vids);
      setAudioDevices(auds);
      if (!videoId && vids[0]) setSelectedVideoId(vids[0].deviceId);
      if (!audioId && auds[0]) setSelectedAudioId(auds[0].deviceId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        setDeviceStatus('Camera/microphone permission was denied. Allow access in your browser site settings and retry.');
      } else if (err instanceof DOMException && err.name === 'NotFoundError') {
        setDeviceStatus('No camera or microphone hardware was detected on this device.');
      } else {
        setDeviceStatus(msg || 'Could not initialize camera/microphone.');
      }
      setCamOn(false);
      setMicOn(false);
    }
  }, [stopPreviewStream]);

  useEffect(() => {
    if (phase === 'lobby') {
      void initDevicePreview();
    }
    return () => {
      if (phase === 'lobby') stopPreviewStream();
    };
  }, [phase, initDevicePreview, stopPreviewStream]);

  const joinLiveRoom = async () => {
    stopPreviewStream();
    setPhase('room');
    setStatus('connecting');
    setErrorText(null);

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

    room.on(RoomEvent.TrackSubscribed, (track: RemoteTrack) => {
      if (track.kind === Track.Kind.Video || track.kind === Track.Kind.Audio) {
        attachTrack(track);
      }
    });
    room.on(RoomEvent.TrackUnsubscribed, (track: RemoteTrack) => {
      track.detach().forEach((el) => el.remove());
    });
    room.on(RoomEvent.ParticipantConnected, () => setRemoteCount(room.remoteParticipants.size));
    room.on(RoomEvent.ParticipantDisconnected, () => setRemoteCount(room.remoteParticipants.size));

    try {
      const { data } = await apiPost<{
        token: string;
        serverUrl: string;
        isHost: boolean;
      }>('/api/livekit/token', { kind, targetId });

      setIsHost(data.isHost);
      await room.connect(data.serverUrl, data.token);
      setRemoteCount(room.remoteParticipants.size);
      setStatus('connected');

      if (camOn) {
        await room.localParticipant.setCameraEnabled(true, selectedVideoId ? { deviceId: selectedVideoId } : undefined).catch(() => setCamOn(false));
      }
      if (micOn) {
        await room.localParticipant.setMicrophoneEnabled(true, selectedAudioId ? { deviceId: selectedAudioId } : undefined).catch(() => setMicOn(false));
      }
      const camPub = room.localParticipant.getTrackPublication(Track.Source.Camera);
      if (camPub?.videoTrack && localVideoRef.current) {
        camPub.videoTrack.attach(localVideoRef.current);
      }
    } catch (err) {
      setStatus('error');
      setErrorText(extractErrorMessage(err, 'Unable to connect to live video room.'));
    }
  };

  useEffect(() => {
    if (phase !== 'room') return;
    const timer = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => {
      window.clearInterval(timer);
      void roomRef.current?.disconnect();
    };
  }, [phase]);

  const toggleMic = async () => {
    const next = !micOn;
    if (phase === 'lobby' && previewStreamRef.current) {
      previewStreamRef.current.getAudioTracks().forEach((t) => { t.enabled = next; });
      setMicOn(next);
      return;
    }
    if (roomRef.current && status === 'connected') {
      await roomRef.current.localParticipant.setMicrophoneEnabled(next);
      setMicOn(next);
    }
  };

  const toggleCam = async () => {
    const next = !camOn;
    if (phase === 'lobby' && previewStreamRef.current) {
      previewStreamRef.current.getVideoTracks().forEach((t) => { t.enabled = next; });
      setCamOn(next);
      return;
    }
    if (roomRef.current && status === 'connected') {
      await roomRef.current.localParticipant.setCameraEnabled(next);
      const camPub = roomRef.current.localParticipant.getTrackPublication(Track.Source.Camera);
      if (next && camPub?.videoTrack && localVideoRef.current) {
        camPub.videoTrack.attach(localVideoRef.current);
      }
      setCamOn(next);
    }
  };

  const toggleScreen = async () => {
    if (!roomRef.current || status !== 'connected') return;
    const next = !screenOn;
    await roomRef.current.localParticipant.setScreenShareEnabled(next);
    setScreenOn(next);
  };

  const handleLeave = async () => {
    stopPreviewStream();
    await roomRef.current?.disconnect();
    onLeave();
  };

  const handleEnd = async () => {
    if (onEndSession) await onEndSession();
    stopPreviewStream();
    await roomRef.current?.disconnect();
    onLeave();
  };

  const mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const secs = String(elapsed % 60).padStart(2, '0');

  if (phase === 'lobby') {
    return (
      <div style={{ background: '#0e1121', color: 'white', borderRadius: 16, padding: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontWeight: 800, fontSize: 17 }}>{title}</span>
              {isDemo && (
                <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: 'rgba(245,158,11,0.2)', color: '#fbbf24' }}>
                  DEMO SESSION
                </span>
              )}
            </div>
            <div style={{ fontSize: 12.5, color: '#9ca3af', marginTop: 4 }}>
              Growly requests camera and microphone permissions so you can preview your audio/video before entering the live room.
            </div>
          </div>
          <button type="button" className="btn btn-outline btn-sm" style={{ color: 'white', borderColor: 'rgba(255,255,255,0.25)' }} onClick={() => void handleLeave()}>
            Back
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(240px, 1fr)', gap: 18, alignItems: 'start' }}>
          <div style={{ background: '#171b33', borderRadius: 12, padding: 12 }}>
            <video
              ref={previewVideoRef}
              autoPlay
              muted
              playsInline
              style={{ width: '100%', borderRadius: 10, background: '#090b16', minHeight: 220, objectFit: 'cover' }}
            />
            <div style={{ display: 'flex', gap: 8, marginTop: 10, justifyContent: 'center' }}>
              <button type="button" className="btn btn-outline btn-sm" style={{ color: 'white', borderColor: 'rgba(255,255,255,0.25)' }} onClick={() => void toggleMic()}>
                {micOn ? <><Mic size={14} /> Mic On</> : <><MicOff size={14} /> Mic Off</>}
              </button>
              <button type="button" className="btn btn-outline btn-sm" style={{ color: 'white', borderColor: 'rgba(255,255,255,0.25)' }} onClick={() => void toggleCam()}>
                {camOn ? <><Video size={14} /> Cam On</> : <><VideoOff size={14} /> Cam Off</>}
              </button>
              <button type="button" className="btn btn-outline btn-sm" style={{ color: 'white', borderColor: 'rgba(255,255,255,0.25)' }} onClick={() => void initDevicePreview(selectedVideoId, selectedAudioId)}>
                Retry Permissions
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: 13, padding: 10, borderRadius: 8, background: 'rgba(255,255,255,0.06)' }}>
              {deviceStatus}
            </div>

            {videoDevices.length > 0 && (
              <div>
                <label style={{ display: 'block', fontSize: 12, color: '#9ca3af', marginBottom: 4 }}>Camera</label>
                <select
                  className="form-input"
                  value={selectedVideoId}
                  onChange={(e) => {
                    setSelectedVideoId(e.target.value);
                    void initDevicePreview(e.target.value, selectedAudioId);
                  }}
                >
                  {videoDevices.map((d, i) => (
                    <option key={d.deviceId || i} value={d.deviceId}>{d.label || `Camera ${i + 1}`}</option>
                  ))}
                </select>
              </div>
            )}

            {audioDevices.length > 0 && (
              <div>
                <label style={{ display: 'block', fontSize: 12, color: '#9ca3af', marginBottom: 4 }}>Microphone</label>
                <select
                  className="form-input"
                  value={selectedAudioId}
                  onChange={(e) => {
                    setSelectedAudioId(e.target.value);
                    void initDevicePreview(selectedVideoId, e.target.value);
                  }}
                >
                  {audioDevices.map((d, i) => (
                    <option key={d.deviceId || i} value={d.deviceId}>{d.label || `Microphone ${i + 1}`}</option>
                  ))}
                </select>
              </div>
            )}

            <button type="button" className="btn btn-primary" onClick={() => void joinLiveRoom()}>
              <Play size={15} /> Join Live Session
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: '#0e1121', color: 'white', borderRadius: 16, padding: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontWeight: 800, fontSize: 17 }}>{title}</span>
            {isDemo && (
              <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: 'rgba(245,158,11,0.2)', color: '#fbbf24' }}>
                DEMO SESSION
              </span>
            )}
          </div>
          <div style={{ fontSize: 12, color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
            <Wifi size={12} color={status === 'connected' ? '#26A99A' : '#F28C28'} />
            <span>{status === 'connected' ? 'LiveKit Connected' : status === 'connecting' ? 'Connecting…' : 'Provider Configuration Required'}</span>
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
        <div style={{ padding: 24, borderRadius: 12, background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.4)', fontSize: 13.5, lineHeight: 1.55 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 6 }}>
            <AlertTriangle size={16} /> {isDemo ? 'DEMO SESSION — Video Provider Not Configured' : 'Live Video Unavailable'}
          </div>
          <div>{errorText}</div>
          {isDemo && (
            <div style={{ marginTop: 8, fontSize: 12.5, color: '#fcd34d' }}>
              This demonstration session does not simulate fake remote participants. Configure LiveKit credentials in <code>.env.local</code> to connect real multi-participant WebRTC streams.
            </div>
          )}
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
