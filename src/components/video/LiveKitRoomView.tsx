'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Room, RoomEvent, Track, type RemoteTrack } from 'livekit-client';
import {
  AlertTriangle, Circle, Mic, MicOff, PhoneOff, Play, ScreenShare, ScreenShareOff, Square, Video, VideoOff, Wifi,
} from 'lucide-react';
import { apiFetch, apiPost, extractErrorMessage } from '@/lib/apiClient';

interface Props {
  kind: 'learning_event' | 'swap_session' | 'workspace_meeting';
  targetId: string;
  title: string;
  isDemo?: boolean;
  onLeave: () => void;
  onEndSession?: () => Promise<void>;
}

interface TokenResponse {
  mode: 'livekit' | 'webrtc_p2p';
  token?: string;
  serverUrl?: string;
  roomName: string;
  isHost: boolean;
  userId: string;
  userName: string;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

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
  const [modeLabel, setModeLabel] = useState<string>('Connecting…');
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

  // Live Recording state
  const [recording, setRecording] = useState(false);
  const [uploadingRec, setUploadingRec] = useState(false);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);

  const previewStreamRef = useRef<MediaStream | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const roomRef = useRef<Room | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const pollTimerRef = useRef<number | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteContainerRef = useRef<HTMLDivElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const stopStream = useCallback((stream: MediaStream | null) => {
    if (stream) stream.getTracks().forEach((t) => t.stop());
  }, []);

  const cleanupAll = useCallback(() => {
    if (pollTimerRef.current) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    for (const pc of peersRef.current.values()) {
      pc.close();
    }
    peersRef.current.clear();
    stopStream(previewStreamRef.current);
    previewStreamRef.current = null;
    stopStream(localStreamRef.current);
    localStreamRef.current = null;
    void roomRef.current?.disconnect();
    roomRef.current = null;
  }, [stopStream]);

  const initDevicePreview = useCallback(async (videoId?: string, audioId?: string) => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setDeviceStatus('Camera/microphone access requires a modern browser on HTTPS or localhost.');
      setCamOn(false);
      setMicOn(false);
      return;
    }

    stopStream(previewStreamRef.current);
    previewStreamRef.current = null;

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
  }, [stopStream]);

  useEffect(() => {
    if (phase === 'lobby') {
      void initDevicePreview();
    }
    return () => {
      if (phase === 'lobby') {
        stopStream(previewStreamRef.current);
        previewStreamRef.current = null;
      }
    };
  }, [phase, initDevicePreview, stopStream]);

  const attachRemoteMedia = useCallback((peerId: string, stream: MediaStream) => {
    if (!remoteContainerRef.current) return;
    let videoEl = document.getElementById(`rtc-remote-${peerId}`) as HTMLVideoElement | null;
    if (!videoEl) {
      videoEl = document.createElement('video');
      videoEl.id = `rtc-remote-${peerId}`;
      videoEl.autoplay = true;
      videoEl.playsInline = true;
      videoEl.style.width = '100%';
      videoEl.style.maxWidth = '420px';
      videoEl.style.borderRadius = '12px';
      videoEl.style.background = '#0f1224';
      remoteContainerRef.current.appendChild(videoEl);
    }
    videoEl.srcObject = stream;
  }, []);

  const removeRemoteMedia = useCallback((peerId: string) => {
    const el = document.getElementById(`rtc-remote-${peerId}`);
    if (el) el.remove();
  }, []);

  const joinLiveRoom = async () => {
    stopStream(previewStreamRef.current);
    previewStreamRef.current = null;
    setPhase('room');
    setStatus('connecting');
    setErrorText(null);

    try {
      const { data } = await apiPost<TokenResponse>('/api/livekit/token', { kind, targetId });
      setIsHost(data.isHost);

      if (data.mode === 'livekit' && data.token && data.serverUrl) {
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
          if (track.kind === Track.Kind.Video || track.kind === Track.Kind.Audio) attachTrack(track);
        });
        room.on(RoomEvent.TrackUnsubscribed, (track: RemoteTrack) => {
          track.detach().forEach((el) => el.remove());
        });
        room.on(RoomEvent.ParticipantConnected, () => setRemoteCount(room.remoteParticipants.size));
        room.on(RoomEvent.ParticipantDisconnected, () => setRemoteCount(room.remoteParticipants.size));

        await room.connect(data.serverUrl, data.token);
        setRemoteCount(room.remoteParticipants.size);
        setModeLabel('LiveKit Cloud Connected');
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
        return;
      }

      // Free WebRTC Peer-to-Peer Mode (Zero API keys required)
      let localStream: MediaStream | null = null;
      if (navigator.mediaDevices?.getUserMedia) {
        try {
          localStream = await navigator.mediaDevices.getUserMedia({
            video: camOn ? (selectedVideoId ? { deviceId: { exact: selectedVideoId } } : true) : false,
            audio: micOn ? (selectedAudioId ? { deviceId: { exact: selectedAudioId } } : true) : false,
          });
        } catch {
          localStream = null;
        }
      }
      localStreamRef.current = localStream;
      if (localVideoRef.current && localStream) {
        localVideoRef.current.srcObject = localStream;
      }

      const roomName = data.roomName;
      let lastCursor = new Date(Date.now() - 5000).toISOString();

      const createPeer = (peerId: string) => {
        let pc = peersRef.current.get(peerId);
        if (pc) return pc;
        pc = new RTCPeerConnection(RTC_CONFIG);
        peersRef.current.set(peerId, pc);
        if (localStream) {
          localStream.getTracks().forEach((track) => pc!.addTrack(track, localStream!));
        }
        pc.onicecandidate = (ev) => {
          if (ev.candidate) {
            void apiPost('/api/rtc/signal', {
              roomName,
              targetId: peerId,
              kind: 'ice',
              payload: ev.candidate.toJSON(),
            }).catch(() => {});
          }
        };
        pc.ontrack = (ev) => {
          if (ev.streams[0]) {
            attachRemoteMedia(peerId, ev.streams[0]);
            setRemoteCount(peersRef.current.size);
          }
        };
        pc.onconnectionstatechange = () => {
          if (pc?.connectionState === 'disconnected' || pc?.connectionState === 'failed' || pc?.connectionState === 'closed') {
            removeRemoteMedia(peerId);
            peersRef.current.delete(peerId);
            setRemoteCount(peersRef.current.size);
          }
        };
        return pc;
      };

      await apiPost('/api/rtc/signal', { roomName, kind: 'join' });
      setModeLabel('WebRTC Peer-to-Peer Connected (Free)');
      setStatus('connected');

      pollTimerRef.current = window.setInterval(async () => {
        try {
          const res = await apiFetch<{
            signals: Array<{
              senderId: string;
              kind: 'join' | 'offer' | 'answer' | 'ice' | 'leave';
              payload?: unknown;
              createdAt: string;
            }>;
          }>(`/api/rtc/signal?roomName=${encodeURIComponent(roomName)}&since=${encodeURIComponent(lastCursor)}`);

          for (const sig of res.data.signals) {
            lastCursor = sig.createdAt;
            if (sig.kind === 'join') {
              const pc = createPeer(sig.senderId);
              const offer = await pc.createOffer();
              await pc.setLocalDescription(offer);
              await apiPost('/api/rtc/signal', {
                roomName,
                targetId: sig.senderId,
                kind: 'offer',
                payload: offer,
              });
            } else if (sig.kind === 'offer' && sig.payload) {
              const pc = createPeer(sig.senderId);
              await pc.setRemoteDescription(new RTCSessionDescription(sig.payload as RTCSessionDescriptionInit));
              const answer = await pc.createAnswer();
              await pc.setLocalDescription(answer);
              await apiPost('/api/rtc/signal', {
                roomName,
                targetId: sig.senderId,
                kind: 'answer',
                payload: answer,
              });
            } else if (sig.kind === 'answer' && sig.payload) {
              const pc = peersRef.current.get(sig.senderId);
              if (pc && !pc.currentRemoteDescription) {
                await pc.setRemoteDescription(new RTCSessionDescription(sig.payload as RTCSessionDescriptionInit));
              }
            } else if (sig.kind === 'ice' && sig.payload) {
              const pc = peersRef.current.get(sig.senderId);
              if (pc) {
                await pc.addIceCandidate(new RTCIceCandidate(sig.payload as RTCIceCandidateInit)).catch(() => {});
              }
            } else if (sig.kind === 'leave') {
              const pc = peersRef.current.get(sig.senderId);
              if (pc) {
                pc.close();
                peersRef.current.delete(sig.senderId);
                removeRemoteMedia(sig.senderId);
                setRemoteCount(peersRef.current.size);
              }
            }
          }
        } catch {
          // ignore transient poll errors
        }
      }, 1500);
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
      cleanupAll();
    };
  }, [phase, cleanupAll]);

  const toggleMic = async () => {
    const next = !micOn;
    if (phase === 'lobby' && previewStreamRef.current) {
      previewStreamRef.current.getAudioTracks().forEach((t) => { t.enabled = next; });
      setMicOn(next);
      return;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((t) => { t.enabled = next; });
      setMicOn(next);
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
    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach((t) => { t.enabled = next; });
      setCamOn(next);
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
    if (roomRef.current && status === 'connected') {
      const next = !screenOn;
      await roomRef.current.localParticipant.setScreenShareEnabled(next);
      setScreenOn(next);
    }
  };

  const toggleRecording = async () => {
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }
    const stream = localStreamRef.current;
    if (!stream) {
      setErrorText('Enable camera or microphone to record live.');
      return;
    }
    recordedChunksRef.current = [];
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
    };
    recorder.onstop = async () => {
      const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
      const file = new File([blob], `growly-live-${Date.now()}.webm`, { type: 'video/webm' });
      setUploadingRec(true);
      try {
        const fd = new FormData();
        fd.append('file', file);
        const res = await fetch('/api/media/upload', { method: 'POST', body: fd, credentials: 'same-origin' });
        const json = await res.json();
        if (res.ok && json.success && json.data?.url) {
          setRecordedUrl(json.data.url);
        } else {
          setErrorText(extractErrorMessage(json, 'Could not upload live recording.'));
        }
      } catch (err) {
        setErrorText(extractErrorMessage(err));
      } finally {
        setUploadingRec(false);
      }
    };
    recorderRef.current = recorder;
    recorder.start(1000);
    setRecording(true);
  };

  const handleLeave = async () => {
    cleanupAll();
    onLeave();
  };

  const handleEnd = async () => {
    if (onEndSession) await onEndSession();
    cleanupAll();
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
              Preview your camera and microphone before entering the face-to-face or group video room.
            </div>
          </div>
          <button type="button" className="btn btn-outline btn-sm" style={{ color: 'white', borderColor: 'rgba(255,255,255,0.25)' }} onClick={() => void handleLeave()}>
            Back
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(240px, 1fr)', gap: 18, alignItems: 'start' }}>
          <div style={{ background: '#171b33', borderRadius: 12, padding: 12 }}>
            <video ref={previewVideoRef} autoPlay muted playsInline style={{ width: '100%', borderRadius: 10, background: '#090b16', minHeight: 220, objectFit: 'cover' }} />
            <div style={{ display: 'flex', gap: 8, marginTop: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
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
                <select className="form-input" value={selectedVideoId} onChange={(e) => { setSelectedVideoId(e.target.value); void initDevicePreview(e.target.value, selectedAudioId); }}>
                  {videoDevices.map((d, i) => <option key={d.deviceId || i} value={d.deviceId}>{d.label || `Camera ${i + 1}`}</option>)}
                </select>
              </div>
            )}
            {audioDevices.length > 0 && (
              <div>
                <label style={{ display: 'block', fontSize: 12, color: '#9ca3af', marginBottom: 4 }}>Microphone</label>
                <select className="form-input" value={selectedAudioId} onChange={(e) => { setSelectedAudioId(e.target.value); void initDevicePreview(selectedVideoId, e.target.value); }}>
                  {audioDevices.map((d, i) => <option key={d.deviceId || i} value={d.deviceId}>{d.label || `Microphone ${i + 1}`}</option>)}
                </select>
              </div>
            )}
            <button type="button" className="btn btn-primary" onClick={() => void joinLiveRoom()}>
              <Play size={15} /> Join Video Room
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
            <span>{status === 'connected' ? modeLabel : status === 'connecting' ? 'Connecting…' : 'Connection Error'}</span>
            <span>· {mins}:{secs}</span>
            <span>· {remoteCount + 1} participant(s)</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-outline btn-sm" style={{ color: 'white', borderColor: 'rgba(255,255,255,0.25)' }} onClick={() => void toggleMic()}>
            {micOn ? <Mic size={14} /> : <MicOff size={14} />}
          </button>
          <button type="button" className="btn btn-outline btn-sm" style={{ color: 'white', borderColor: 'rgba(255,255,255,0.25)' }} onClick={() => void toggleCam()}>
            {camOn ? <Video size={14} /> : <VideoOff size={14} />}
          </button>
          {roomRef.current && (
            <button type="button" className="btn btn-outline btn-sm" style={{ color: 'white', borderColor: 'rgba(255,255,255,0.25)' }} onClick={() => void toggleScreen()}>
              {screenOn ? <ScreenShareOff size={14} /> : <ScreenShare size={14} />}
            </button>
          )}
          {!roomRef.current && status === 'connected' && (
            <button
              type="button"
              className={`btn btn-sm ${recording ? 'btn-danger' : 'btn-outline'}`}
              style={!recording ? { color: 'white', borderColor: 'rgba(255,255,255,0.25)' } : undefined}
              disabled={uploadingRec}
              onClick={() => void toggleRecording()}
            >
              {recording ? <><Square size={13} /> Stop Recording</> : <><Circle size={13} fill="#ef4444" color="#ef4444" /> Record Live</>}
            </button>
          )}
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

      {uploadingRec && (
        <div style={{ padding: 10, borderRadius: 8, background: 'rgba(59,63,158,0.25)', marginBottom: 12, fontSize: 13 }}>
          Uploading live recording to Growly persistent storage…
        </div>
      )}
      {recordedUrl && (
        <div style={{ padding: 12, borderRadius: 8, background: 'rgba(13,148,136,0.2)', border: '1px solid rgba(13,148,136,0.45)', marginBottom: 12, fontSize: 13 }}>
          <strong>Recording saved!</strong> Replay URL:{' '}
          <a href={recordedUrl} target="_blank" rel="noreferrer" style={{ color: '#5eead4', textDecoration: 'underline' }}>
            {recordedUrl}
          </a>
        </div>
      )}

      {status === 'error' ? (
        <div style={{ padding: 24, borderRadius: 12, background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.4)', fontSize: 13.5 }}>
          <AlertTriangle size={16} style={{ display: 'inline', marginRight: 6 }} />
          {errorText}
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
