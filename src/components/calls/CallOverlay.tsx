import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  UserPlus,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ActiveCallState, UserAccount } from '../../types';
import { Avatar } from '../ui/Common';
import { formatDuration } from '../../utils/format';

interface CallOverlayProps {
  call: ActiveCallState;
  currentUser: UserAccount;
  users: UserAccount[];
  onAccept: () => void;
  onHangup: () => void;
  onToggleMic: () => void;
  onToggleCamera: () => void;
  onToggleSpeaker: () => void;
  onInviteUser: (userId: string) => void;
  onSetActiveSpeaker: (userId: string) => void;
}

export const CallOverlay: React.FC<CallOverlayProps> = ({
  call,
  currentUser,
  users,
  onAccept,
  onHangup,
  onToggleMic,
  onToggleCamera,
  onToggleSpeaker,
  onInviteUser,
  onSetActiveSpeaker,
}) => {
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [mediaStatus, setMediaStatus] = useState<string>('');
  const [showInvite, setShowInvite] = useState(false);

  const usersById = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);
  const caller = usersById.get(call.callerId);

  // Request real camera/microphone via getUserMedia (WebRTC-ready architecture)
  useEffect(() => {
    if (call.status !== 'connected') return;

    let cancelled = false;
    async function initMedia() {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setMediaStatus('Mode démonstration actif (aucun périphérique média détecté).');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: call.mode === 'video',
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
        setMediaStatus('');
      } catch {
        setMediaStatus('Caméra ou micro non autorisé : mode simulation fluide actif.');
      }
    }

    initMedia();

    return () => {
      cancelled = true;
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    };
  }, [call.status, call.mode]);

  // Apply mute/camera toggles to real tracks if available
  useEffect(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    stream.getAudioTracks().forEach((track) => {
      track.enabled = !call.micMuted;
    });
    stream.getVideoTracks().forEach((track) => {
      track.enabled = !call.cameraOff;
    });
  }, [call.micMuted, call.cameraOff]);

  // Call duration timer
  useEffect(() => {
    if (call.status !== 'connected') {
      setElapsed(0);
      return;
    }
    const timer = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - call.startedAt) / 1000));
    }, 500);
    return () => window.clearInterval(timer);
  }, [call.status, call.startedAt]);

  // Simulate active speaker rotation among connected participants
  useEffect(() => {
    if (call.status !== 'connected' || call.participantIds.length < 2) return;
    const interval = window.setInterval(() => {
      const next =
        call.participantIds[Math.floor(Math.random() * call.participantIds.length)];
      onSetActiveSpeaker(next);
    }, 3800);
    return () => window.clearInterval(interval);
  }, [call.status, call.participantIds, onSetActiveSpeaker]);

  const invitableUsers = useMemo(
    () =>
      users.filter(
        (u) => u.id !== currentUser.id && !call.participantIds.includes(u.id)
      ),
    [users, currentUser.id, call.participantIds]
  );

  // Incoming Call Screen
  if (call.status === 'incoming') {
    return (
      <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#201916]/90 p-4 backdrop-blur-sm">
        <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#2C2420] p-8 text-center text-[#FBF7F2] shadow-2xl">
          <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full ring-4 ring-[#A63D32]/50">
            <Avatar user={caller} size="xl" />
          </div>
          <p className="mt-5 text-xs text-[#D8CEC5]">
            {call.mode === 'video' ? 'Appel vidéo entrant' : 'Appel vocal entrant'}
            {call.isGroup ? ' de groupe' : ''}
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold">
            {call.title}
          </h2>
          <p className="mt-1 text-sm text-[#C6B9AE]">
            {caller ? `${caller.fullName} · ${caller.apartment}` : 'Voisin du Bâtiment 54'}
          </p>

          <div className="mt-8 flex items-center justify-center gap-6">
            <button
              type="button"
              onClick={onHangup}
              className="flex h-14 w-14 flex-col items-center justify-center rounded-full bg-[#A63D32] text-white transition-transform hover:scale-105 hover:bg-[#8C3127]"
              aria-label="Refuser l’appel"
            >
              <PhoneOff className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={onAccept}
              className="flex h-14 w-14 flex-col items-center justify-center rounded-full bg-[#1F6E4A] text-white transition-transform hover:scale-105 hover:bg-[#18593C]"
              aria-label="Décrocher"
            >
              {call.mode === 'video' ? <Video className="h-6 w-6" /> : <Phone className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const participants = call.participantIds
    .map((id) => usersById.get(id))
    .filter((u): u is UserAccount => Boolean(u));

  const gridCols =
    participants.length <= 1
      ? 'grid-cols-1'
      : participants.length === 2
        ? 'grid-cols-1 sm:grid-cols-2'
        : participants.length <= 4
          ? 'grid-cols-2'
          : 'grid-cols-2 lg:grid-cols-3';

  return (
    <div className="fixed inset-0 z-[90] flex flex-col bg-[#1F1916] text-[#FBF7F2]">
      {/* Call Top Header */}
      <div className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <h2 className="truncate font-display text-base font-semibold sm:text-lg">
            {call.title}
          </h2>
          <p className="text-xs text-[#CFC4BA] tabular-nums">
            {call.status === 'ringing'
              ? 'Appel en cours…'
              : `${call.mode === 'video' ? 'Vidéo' : 'Audio'} · ${formatDuration(elapsed)} · ${participants.length} participant${participants.length > 1 ? 's' : ''}`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowInvite((p) => !p)}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-white/10 px-3 text-xs font-medium text-[#FBF7F2] hover:bg-white/20"
        >
          <UserPlus className="h-4 w-4" />
          <span className="hidden sm:inline">Inviter un voisin</span>
        </button>
      </div>

      {mediaStatus && (
        <div className="bg-[#382C26] px-4 py-1.5 text-center text-xs text-[#E7D3BF]">
          {mediaStatus}
        </div>
      )}

      {/* Adaptive Participant Grid */}
      <div className="relative flex flex-1 overflow-hidden p-4 sm:p-6">
        <div className={`grid w-full gap-3 sm:gap-4 ${gridCols}`}>
          {participants.map((p) => {
            const isLocal = p.id === currentUser.id;
            const isSpeaking = call.status === 'connected' && call.activeSpeakerId === p.id && !(isLocal && call.micMuted);
            return (
              <div
                key={p.id}
                className={`relative flex min-h-[180px] flex-col items-center justify-center overflow-hidden rounded-2xl bg-[#2E2521] transition-shadow ${
                  isSpeaking ? 'ring-2 ring-[#E07A5F] shadow-lg' : 'ring-1 ring-white/10'
                }`}
              >
                {isLocal && call.mode === 'video' && !call.cameraOff && (
                  <video
                    ref={localVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className="absolute inset-0 h-full w-full object-cover [transform:scaleX(-1)]"
                  />
                )}

                {(!isLocal || call.mode === 'audio' || call.cameraOff || !localStreamRef.current) && (
                  <div className="relative z-0 flex flex-col items-center gap-3 p-4 text-center">
                    <Avatar user={p} size="xl" />
                    <div>
                      <div className="font-display text-sm font-semibold">
                        {p.fullName}{isLocal ? ' (Vous)' : ''}
                      </div>
                      <div className="text-xs text-[#C6B9AE]">
                        {isSpeaking ? 'En train de parler…' : p.apartment}
                      </div>
                    </div>
                  </div>
                )}

                {/* Bottom nameplate */}
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                  <span className="truncate rounded-md bg-black/55 px-2.5 py-1 text-[11px] font-medium backdrop-blur-sm">
                    {p.fullName}{isLocal ? ' (Vous)' : ''}
                  </span>
                  {isLocal && call.micMuted && (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#A63D32]">
                      <MicOff className="h-3 w-3" />
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Invite neighbor drawer */}
        {showInvite && (
          <div className="absolute bottom-4 right-4 top-4 z-20 flex w-72 flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#2C2420] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <span className="text-xs font-semibold">Inviter un voisin</span>
              <button
                type="button"
                onClick={() => setShowInvite(false)}
                className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="slim-scroll flex-1 overflow-y-auto p-2">
              {invitableUsers.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    onInviteUser(u.id);
                    setShowInvite(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs hover:bg-white/10"
                >
                  <Avatar user={u} size="xs" showPresence />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{u.fullName}</div>
                    <div className="truncate text-[10px] text-[#C6B9AE]">{u.apartment}</div>
                  </div>
                  <span className="text-[#E07A5F]">Inviter</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Controls Footer */}
      <div className="pb-safe border-t border-white/10 bg-[#191411] px-4 py-4">
        <div className="mx-auto flex max-w-md items-center justify-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={onToggleMic}
            className={`flex h-12 w-12 items-center justify-center rounded-full transition-colors sm:h-13 sm:w-13 ${
              call.micMuted ? 'bg-[#A63D32] text-white' : 'bg-white/12 text-white hover:bg-white/20'
            }`}
            title={call.micMuted ? 'Activer le micro' : 'Couper le micro'}
            aria-label={call.micMuted ? 'Activer le micro' : 'Couper le micro'}
          >
            {call.micMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={onToggleCamera}
            className={`flex h-12 w-12 items-center justify-center rounded-full transition-colors sm:h-13 sm:w-13 ${
              call.cameraOff ? 'bg-[#A63D32] text-white' : 'bg-white/12 text-white hover:bg-white/20'
            }`}
            title={call.cameraOff ? 'Activer la caméra' : 'Couper la caméra'}
            aria-label={call.cameraOff ? 'Activer la caméra' : 'Couper la caméra'}
          >
            {call.cameraOff ? <VideoOff className="h-5 w-5" /> : <Video className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={onToggleSpeaker}
            className={`flex h-12 w-12 items-center justify-center rounded-full transition-colors sm:h-13 sm:w-13 ${
              !call.speakerOn ? 'bg-white/25 text-white' : 'bg-white/12 text-white hover:bg-white/20'
            }`}
            title={call.speakerOn ? 'Couper le haut-parleur' : 'Activer le haut-parleur'}
            aria-label={call.speakerOn ? 'Couper le haut-parleur' : 'Activer le haut-parleur'}
          >
            {call.speakerOn ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={onHangup}
            className="flex h-12 items-center gap-2 rounded-full bg-[#C0392B] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#9E2D22] sm:h-13"
            aria-label="Raccrocher"
          >
            <PhoneOff className="h-5 w-5" />
            <span>Raccrocher</span>
          </button>
        </div>
      </div>
    </div>
  );
};
