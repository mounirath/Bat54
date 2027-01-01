import React, { useMemo, useRef, useState } from 'react';
import { Minus, Phone, Users, Video, X } from 'lucide-react';
import { ChatHeadState, ChatMessage, Conversation, MessageKind, UserAccount } from '../../types';
import { Avatar } from '../ui/Common';
import { useI18n } from '../../i18n/I18nContext';
import {
  AutoPurgeBanner,
  getConversationDisplay,
  MessageComposer,
  MessageList,
} from './MessageParts';

interface ChatHeadsDockProps {
  currentUser: UserAccount;
  users: UserAccount[];
  conversations: Conversation[];
  messages: ChatMessage[];
  chatHeads: ChatHeadState[];
  onToggleMinimize: (conversationId: string) => void;
  onCloseHead: (conversationId: string) => void;
  onSendMessage: (
    conversationId: string,
    payload: { kind: MessageKind; text?: string; mediaUrl?: string; audioDuration?: number }
  ) => void;
  onStartCall: (conversationId: string, mode: 'audio' | 'video') => void;
  onOpenInbox: (conversationId: string) => void;
}

export const ChatHeadsDock: React.FC<ChatHeadsDockProps> = ({
  currentUser,
  users,
  conversations,
  messages,
  chatHeads,
  onToggleMinimize,
  onCloseHead,
  onSendMessage,
  onStartCall,
  onOpenInbox,
}) => {
  const { lang } = useI18n();
  const usersById = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);
  const [pressingId, setPressingId] = useState<string | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);

  const cancelLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    setPressingId(null);
  };

  const startLongPress = (conversationId: string) => {
    cancelLongPress();
    longPressTriggeredRef.current = false;
    setPressingId(conversationId);
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      setPressingId(null);
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(35);
      }
      onCloseHead(conversationId);
    }, 600);
  };

  if (chatHeads.length === 0) return null;

  const openWindows = chatHeads.filter((h) => !h.minimized).slice(-2);

  return (
    <div className="pointer-events-none fixed bottom-16 right-3 z-50 flex items-end gap-3 lg:bottom-4 lg:right-5">
      {/* Expanded Mini-Chat Windows (Desktop & Tablet) */}
      <div className="hidden items-end gap-3 md:flex">
        {openWindows.map((head) => {
          const conv = conversations.find((c) => c.id === head.conversationId);
          if (!conv) return null;
          const meta = getConversationDisplay(conv, currentUser.id, usersById);
          const thread = messages
            .filter((m) => m.conversationId === conv.id)
            .sort((a, b) => a.timestamp - b.timestamp);
          const isGroup = conv.type !== 'direct';

          return (
            <div
              key={conv.id}
              className="pointer-events-auto flex h-[430px] w-[328px] flex-col overflow-hidden rounded-t-2xl rounded-b-lg border border-[#DDD8CE] bg-white shadow-2xl"
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-2 bg-[#2C2420] px-3 py-2.5 text-[#FBF7F2]">
                <button
                  type="button"
                  onClick={() => onOpenInbox(conv.id)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  title="Ouvrir dans la messagerie complète"
                >
                  {conv.type === 'direct' ? (
                    <Avatar user={meta.peer} size="xs" showPresence />
                  ) : (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#A63D32]">
                      <Users className="h-3.5 w-3.5" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold leading-tight">
                      {meta.title}
                    </div>
                    <div className="truncate text-[10px] text-[#D8CEC5]">
                      {meta.subtitle}
                    </div>
                  </div>
                </button>
                <div className="flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => onStartCall(conv.id, 'audio')}
                    className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-white/15"
                    title="Appel vocal"
                    aria-label="Appel vocal"
                  >
                    <Phone className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartCall(conv.id, 'video')}
                    className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-white/15"
                    title="Appel vidéo"
                    aria-label="Appel vidéo"
                  >
                    <Video className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleMinimize(conv.id)}
                    className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-white/15"
                    title="Réduire"
                    aria-label="Réduire la fenêtre"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onCloseHead(conv.id)}
                    className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-white/15"
                    title="Fermer"
                    aria-label="Fermer la fenêtre"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <AutoPurgeBanner compact />

              <MessageList
                messages={thread}
                currentUserId={currentUser.id}
                usersById={usersById}
                showSenderNames={isGroup}
                compact
              />

              <MessageComposer
                compact
                onSend={(payload) => onSendMessage(conv.id, payload)}
              />
            </div>
          );
        })}
      </div>

      {/* Floating Circular Bubbles Stack (Chat Heads) */}
      <div className="pointer-events-auto flex flex-col items-end gap-2.5">
        {chatHeads.map((head) => {
          const conv = conversations.find((c) => c.id === head.conversationId);
          if (!conv) return null;
          const meta = getConversationDisplay(conv, currentUser.id, usersById);
          const unread = conv.unreadBy[currentUser.id] ?? 0;

          return (
            <div key={conv.id} className="group relative flex flex-col items-end">
              <button
                type="button"
                onPointerDown={() => startLongPress(conv.id)}
                onPointerUp={cancelLongPress}
                onPointerLeave={cancelLongPress}
                onPointerCancel={cancelLongPress}
                onContextMenu={(e) => e.preventDefault()}
                onClick={() => {
                  if (longPressTriggeredRef.current) {
                    longPressTriggeredRef.current = false;
                    return;
                  }
                  if (window.innerWidth < 768) {
                    onOpenInbox(conv.id);
                  } else {
                    onToggleMinimize(conv.id);
                  }
                }}
                className={`relative flex h-12 w-12 select-none touch-none items-center justify-center rounded-full shadow-lg transition-transform duration-150 ${
                  pressingId === conv.id
                    ? 'scale-90 ring-4 ring-[#A63D32]'
                    : head.minimized
                      ? 'ring-2 ring-white hover:scale-105'
                      : 'ring-2 ring-[#A63D32] hover:scale-105'
                }`}
                title={`${meta.title} — ${lang === 'ar' ? 'اضغط مطولاً للإغلاق' : 'Appui long pour fermer'}`}
                aria-label={`${meta.title} — ${lang === 'ar' ? 'اضغط مطولاً للإغلاق' : 'Appui long pour fermer'}`}
              >
                {conv.type === 'direct' ? (
                  <Avatar user={meta.peer} size="lg" showPresence />
                ) : (
                  <span
                    className={`flex h-12 w-12 items-center justify-center rounded-full text-[#FBF7F2] ${
                      conv.type === 'general' ? 'bg-[#A63D32]' : 'bg-[#4A5D52]'
                    }`}
                  >
                    <Users className="h-5 w-5" />
                  </span>
                )}
                {unread > 0 && (
                  <span className="absolute -left-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-[#A63D32] px-1 text-[10px] font-bold text-white tabular-nums">
                    {unread}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => onCloseHead(conv.id)}
                className="absolute -right-1 -top-1 hidden h-5 w-5 items-center justify-center rounded-full bg-[#2C2420] text-white shadow group-hover:flex"
                aria-label={`Fermer la bulle ${meta.title}`}
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          );
        })}
        <span className="rounded-full bg-[#2C2420]/75 px-2 py-0.5 text-[9px] font-medium text-[#FBF7F2] backdrop-blur-xs">
          {lang === 'ar' ? 'اضغط مطولاً للإغلاق' : 'Appui long : fermer'}
        </span>
      </div>
    </div>
  );
};
