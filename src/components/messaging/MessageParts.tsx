import React, { useEffect, useRef, useState } from 'react';
import {
  Clock,
  Image as ImageIcon,
  Languages,
  Loader2,
  Mic,
  Pause,
  Play,
  Send,
  Square,
  Trash2,
  Video,
} from 'lucide-react';
import { ChatMessage, Conversation, MessageKind, UserAccount } from '../../types';
import { Avatar, MediaFrame } from '../ui/Common';
import { InlineTranslator } from '../ui/InlineTranslator';
import { isIdbMediaUrl, resolveMediaUrl, saveMediaFile } from '../../data/mediaStorage';
import { useI18n } from '../../i18n/I18nContext';
import { getSuggestedTargetLang, translateText } from '../../services/translate';
import { daysUntilPurge, formatDuration, formatTimeFr } from '../../utils/format';

export function getConversationDisplay(
  conv: Conversation,
  currentUserId: string,
  usersById: Map<string, UserAccount>
): { title: string; subtitle: string; peer?: UserAccount; isOnline: boolean } {
  if (conv.type === 'general') {
    const online = conv.participantIds.filter((id) => usersById.get(id)?.isOnline).length;
    return {
      title: conv.name,
      subtitle: `${conv.participantIds.length} membres · ${online} en ligne`,
      isOnline: online > 0,
    };
  }
  if (conv.type === 'group') {
    return {
      title: conv.name,
      subtitle: `${conv.participantIds.length} voisins`,
      isOnline: conv.participantIds.some(
        (id) => id !== currentUserId && usersById.get(id)?.isOnline
      ),
    };
  }
  const peerId = conv.participantIds.find((id) => id !== currentUserId) ?? currentUserId;
  const peer = usersById.get(peerId);
  return {
    title: peer?.fullName ?? 'Voisin',
    subtitle: peer ? `${peer.apartment} · ${peer.isOnline ? 'En ligne' : 'Hors ligne'}` : 'Hors ligne',
    peer,
    isOnline: Boolean(peer?.isOnline),
  };
}

export const AutoPurgeBanner: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { t } = useI18n();
  return (
    <div
      className={`flex items-start gap-2 border-b border-[#EAE1D5] bg-[#FBF7F2] text-[#5C514B] ${
        compact ? 'px-3 py-2 text-[11px] leading-snug' : 'px-4 py-2.5 text-xs'
      }`}
    >
      <Clock className={`${compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} mt-0.5 shrink-0 text-[#A15C13]`} />
      <span>{t.purgeBanner}</span>
    </div>
  );
};

interface VoicePlayerProps {
  src?: string;
  duration?: number;
  isMine: boolean;
}

export const VoicePlayer: React.FC<VoicePlayerProps> = ({ src, duration = 6, isMine }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const simTimerRef = useRef<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [resolvedAudioSrc, setResolvedAudioSrc] = useState<string | null>(
    src && !isIdbMediaUrl(src) ? src : null
  );

  useEffect(() => {
    let active = true;
    if (!src) {
      setResolvedAudioSrc(null);
      return;
    }
    if (!isIdbMediaUrl(src)) {
      setResolvedAudioSrc(src);
      return;
    }
    resolveMediaUrl(src).then((res) => {
      if (active) setResolvedAudioSrc(res.src);
    });
    return () => {
      active = false;
    };
  }, [src]);

  useEffect(() => {
    return () => {
      if (simTimerRef.current) window.clearInterval(simTimerRef.current);
    };
  }, []);

  const togglePlay = async () => {
    if (resolvedAudioSrc && audioRef.current) {
      if (playing) {
        audioRef.current.pause();
        setPlaying(false);
      } else {
        try {
          await audioRef.current.play();
          setPlaying(true);
        } catch {
          runSimulatedPlayback();
        }
      }
      return;
    }
    if (playing) {
      if (simTimerRef.current) window.clearInterval(simTimerRef.current);
      setPlaying(false);
    } else {
      runSimulatedPlayback();
    }
  };

  const runSimulatedPlayback = () => {
    setPlaying(true);
    setElapsed(0);
    if (simTimerRef.current) window.clearInterval(simTimerRef.current);
    simTimerRef.current = window.setInterval(() => {
      setElapsed((prev) => {
        if (prev + 0.2 >= duration) {
          if (simTimerRef.current) window.clearInterval(simTimerRef.current);
          setPlaying(false);
          return 0;
        }
        return prev + 0.2;
      });
    }, 200);
  };

  const pct = duration > 0 ? Math.min(100, (elapsed / duration) * 100) : 0;
  const bars = [30, 58, 42, 85, 65, 92, 50, 74, 38, 62, 80, 48, 70, 52, 36, 60, 44, 72];

  return (
    <div className="flex min-w-[200px] items-center gap-2.5 py-0.5">
      {resolvedAudioSrc && (
        <audio
          ref={audioRef}
          src={resolvedAudioSrc}
          onTimeUpdate={(e) => setElapsed(e.currentTarget.currentTime)}
          onEnded={() => {
            setPlaying(false);
            setElapsed(0);
          }}
        />
      )}
      <button
        type="button"
        onClick={togglePlay}
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
          isMine
            ? 'bg-white/20 text-white hover:bg-white/30'
            : 'bg-[#A63D32] text-white hover:bg-[#8C3127]'
        }`}
        aria-label={playing ? 'Mettre en pause le message vocal' : 'Écouter le message vocal'}
      >
        {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="ml-0.5 h-3.5 w-3.5" />}
      </button>
      <div className="flex flex-1 flex-col gap-1">
        <div className="flex h-5 items-center gap-[2px]">
          {bars.map((h, i) => {
            const active = (i / bars.length) * 100 <= pct;
            return (
              <span
                key={i}
                className={`w-[3px] rounded-full transition-colors ${
                  isMine
                    ? active
                      ? 'bg-white'
                      : 'bg-white/40'
                    : active
                      ? 'bg-[#A63D32]'
                      : 'bg-[#C9C1B8]'
                }`}
                style={{ height: `${h}%` }}
              />
            );
          })}
        </div>
        <span
          className={`text-[10px] tabular-nums ${
            isMine ? 'text-white/80' : 'text-[#847871]'
          }`}
        >
          {playing ? formatDuration(elapsed) : formatDuration(duration)} · Message vocal
        </span>
      </div>
    </div>
  );
};

interface MessageListProps {
  messages: ChatMessage[];
  currentUserId: string;
  usersById: Map<string, UserAccount>;
  showSenderNames: boolean;
  compact?: boolean;
}

export const MessageList: React.FC<MessageListProps> = ({
  messages,
  currentUserId,
  usersById,
  showSenderNames,
  compact = false,
}) => {
  const { autoTranslate } = useI18n();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
        <p className="text-sm font-medium text-[#2C2420]">Démarrez la conversation</p>
        <p className="mt-1 text-xs text-[#847871]">
          Écrivez un message, envoyez une photo ou un message vocal.
        </p>
      </div>
    );
  }

  return (
    <div className={`slim-scroll flex-1 overflow-y-auto ${compact ? 'space-y-2.5 p-3' : 'space-y-3 p-4'}`}>
      {messages.map((msg) => {
        const isMine = msg.senderId === currentUserId;
        const sender = usersById.get(msg.senderId);
        const daysLeft = daysUntilPurge(msg.timestamp);

        return (
          <div
            key={msg.id}
            className={`flex items-end gap-2 ${isMine ? 'justify-end' : 'justify-start'}`}
          >
            {!isMine && <Avatar user={sender} size="xs" />}
            <div className={`flex max-w-[78%] flex-col ${isMine ? 'items-end' : 'items-start'}`}>
              {showSenderNames && !isMine && sender && (
                <span className="mb-0.5 px-1 text-[11px] font-medium text-[#5C514B]">
                  {sender.fullName} · {sender.apartment}
                </span>
              )}
              <div
                className={`overflow-hidden rounded-2xl ${
                  isMine
                    ? 'rounded-br-sm bg-[#A63D32] text-[#FBF7F2]'
                    : 'rounded-bl-sm bg-[#F0EEEA] text-[#2C2420]'
                } ${msg.kind === 'image' || msg.kind === 'video' ? 'p-1' : 'px-3.5 py-2'}`}
              >
                {msg.kind === 'image' && msg.mediaUrl && (
                  <div className="overflow-hidden rounded-xl">
                    <MediaFrame
                      src={msg.mediaUrl}
                      alt={msg.text ?? 'Photo partagée'}
                      type="image"
                      className={compact ? 'max-h-40 w-full object-cover' : 'max-h-64 w-full object-cover'}
                    />
                  </div>
                )}
                {msg.kind === 'video' && msg.mediaUrl && (
                  <div className="overflow-hidden rounded-xl">
                    <MediaFrame
                      src={msg.mediaUrl}
                      alt={msg.text ?? 'Vidéo partagée'}
                      type="video"
                      className={compact ? 'max-h-40 w-full object-cover' : 'max-h-64 w-full object-cover'}
                    />
                  </div>
                )}
                {msg.kind === 'audio' && (
                  <VoicePlayer src={msg.mediaUrl} duration={msg.audioDuration} isMine={isMine} />
                )}
                {msg.text && (
                  <div className={msg.kind === 'image' || msg.kind === 'video' ? 'px-2 py-1.5' : ''}>
                    <p className="whitespace-pre-wrap text-[13px] leading-relaxed">
                      {msg.text}
                    </p>
                    <InlineTranslator
                      text={msg.text}
                      autoTrigger={autoTranslate && !isMine}
                      onDark={isMine}
                      compact
                    />
                  </div>
                )}
              </div>
              <span className="mt-0.5 px-1 text-[10px] text-[#847871] tabular-nums">
                {formatTimeFr(msg.timestamp)} · suppr. dans {daysLeft} j
              </span>
            </div>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
};

interface MessageComposerProps {
  onSend: (payload: {
    kind: MessageKind;
    text?: string;
    mediaUrl?: string;
    audioDuration?: number;
  }) => void;
  compact?: boolean;
}

export const MessageComposer: React.FC<MessageComposerProps> = ({ onSend, compact = false }) => {
  const { lang } = useI18n();
  const [text, setText] = useState('');
  const [translatingDraft, setTranslatingDraft] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [micNote, setMicNote] = useState('');

  const handleTranslateDraft = async () => {
    if (!text.trim() || translatingDraft) return;
    setTranslatingDraft(true);
    setMicNote('');
    try {
      const target = getSuggestedTargetLang(text);
      const res = await translateText(text, target, { immediate: true });
      setText(res.translatedText);
    } catch (err) {
      setMicNote(
        err instanceof Error
          ? err.message
          : lang === 'ar'
            ? 'تعذّرت الترجمة الآن.'
            : 'Traduction indisponible pour le moment.'
      );
    } finally {
      setTranslatingDraft(false);
    }
  };

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const streamRef = useRef<MediaStream | null>(null);
  const imageRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const submitText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend({ kind: 'text', text: text.trim() });
    setText('');
  };

  const handleMediaPick = async (e: React.ChangeEvent<HTMLInputElement>, kind: 'image' | 'video') => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const saved = await saveMediaFile(file, {
        kind,
        source: 'chat',
        fileName: file.name,
      });
      onSend({ kind, mediaUrl: saved.url, text: undefined });
    } catch {
      setMicNote('Impossible de stocker ce fichier (IndexedDB).');
    }
    e.target.value = '';
  };

  const startRecording = async () => {
    setMicNote('');
    setRecordSeconds(0);
    startTimeRef.current = Date.now();
    chunksRef.current = [];

    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;

        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunksRef.current.push(ev.data);
        };
        recorder.onstop = () => {
          const duration = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
          const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
          saveMediaFile(blob, {
            kind: 'audio',
            source: 'chat',
            fileName: `vocal_${Date.now()}.webm`,
          })
            .then((saved) => {
              onSend({
                kind: 'audio',
                mediaUrl: saved.url,
                audioDuration: duration,
              });
            })
            .catch(() => {
              onSend({ kind: 'audio', audioDuration: duration });
            });
          stream.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
        };
        recorder.start();
        setRecording(true);
        timerRef.current = window.setInterval(() => {
          setRecordSeconds(Math.floor((Date.now() - startTimeRef.current) / 1000));
        }, 250);
        return;
      } catch {
        setMicNote('Micro indisponible : enregistrement simulé activé.');
      }
    } else {
      setMicNote('Mode vocal simulé.');
    }

    // Graceful simulated voice recording when mic permission is absent
    mediaRecorderRef.current = null;
    setRecording(true);
    timerRef.current = window.setInterval(() => {
      setRecordSeconds(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 250);
  };

  const stopRecording = (send: boolean) => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const elapsed = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
    const recorder = mediaRecorderRef.current;

    if (recorder && recorder.state !== 'inactive') {
      if (!send) {
        recorder.onstop = () => {
          streamRef.current?.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
        };
      }
      recorder.stop();
    } else if (send) {
      onSend({ kind: 'audio', audioDuration: elapsed });
    }
    setRecording(false);
    setRecordSeconds(0);
    setMicNote('');
  };

  return (
    <div className={`border-t border-[#EAE6DF] bg-white ${compact ? 'p-2' : 'p-3'}`}>
      {micNote && (
        <div className="mb-1.5 px-1 text-[11px] text-[#A15C13]">{micNote}</div>
      )}
      <input
        ref={imageRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleMediaPick(e, 'image')}
      />
      <input
        ref={videoRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => handleMediaPick(e, 'video')}
      />

      {recording ? (
        <div className="flex items-center justify-between gap-2 rounded-full bg-[#F7EBE9] px-3 py-1.5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#A63D32] tabular-nums">
            <span className="h-2.5 w-2.5 rounded-full bg-[#A63D32]" />
            <span>Enregistrement · {formatDuration(recordSeconds)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => stopRecording(false)}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#5C514B] hover:text-[#A63D32]"
              aria-label="Annuler l’enregistrement"
              title="Annuler"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => stopRecording(true)}
              className="flex h-8 items-center gap-1 rounded-full bg-[#A63D32] px-3 text-xs font-medium text-white hover:bg-[#8C3127]"
            >
              <Square className="h-3 w-3 fill-current" />
              Envoyer
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submitText} className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => imageRef.current?.click()}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#5C514B] hover:bg-[#F3F2EF] hover:text-[#2C2420]"
            title="Envoyer une photo"
            aria-label="Envoyer une photo"
          >
            <ImageIcon className="h-[18px] w-[18px]" />
          </button>
          {!compact && (
            <button
              type="button"
              onClick={() => videoRef.current?.click()}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#5C514B] hover:bg-[#F3F2EF] hover:text-[#2C2420]"
              title="Envoyer une vidéo"
              aria-label="Envoyer une vidéo"
            >
              <Video className="h-[18px] w-[18px]" />
            </button>
          )}
          <button
            type="button"
            onClick={startRecording}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#5C514B] hover:bg-[#F7EBE9] hover:text-[#A63D32]"
            title="Enregistrer un message vocal"
            aria-label="Enregistrer un message vocal"
          >
            <Mic className="h-[18px] w-[18px]" />
          </button>
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={
              compact
                ? lang === 'ar'
                  ? 'رسالة…'
                  : 'Message…'
                : lang === 'ar'
                  ? 'اكتب رسالة (ترجمة فورية FR ⇄ AR)…'
                  : 'Écrire un message (trad. instantanée FR ⇄ AR)…'
            }
            className="h-9 min-w-0 flex-1 rounded-full bg-[#F3F2EF] px-3.5 text-sm text-[#2C2420] placeholder:text-[#847871] focus:outline-none focus:ring-2 focus:ring-[#A63D32]/20"
          />
          {text.trim().length > 0 && (
            <button
              type="button"
              disabled={translatingDraft}
              onClick={() => void handleTranslateDraft()}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FBF7F2] text-[#A63D32] transition-colors hover:bg-[#F7EBE9] disabled:opacity-50"
              title={lang === 'ar' ? 'ترجمة الرسالة قبل الإرسال' : 'Traduire le message avant envoi (FR ⇄ AR)'}
              aria-label="Traduire le brouillon"
            >
              {translatingDraft ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Languages className="h-4 w-4" />
              )}
            </button>
          )}
          <button
            type="submit"
            disabled={!text.trim()}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#A63D32] text-white transition-colors hover:bg-[#8C3127] disabled:opacity-40"
            aria-label="Envoyer"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      )}
    </div>
  );
};
