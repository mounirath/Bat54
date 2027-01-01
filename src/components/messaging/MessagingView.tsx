import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Languages,
  MessageSquarePlus,
  Phone,
  PhoneIncoming,
  PictureInPicture2,
  Plus,
  Trash2,
  Users,
  Video,
  X,
} from 'lucide-react';
import { ChatMessage, Conversation, MessageKind, PurgeSummary, UserAccount } from '../../types';
import { Avatar } from '../ui/Common';
import { MediaStoragePanel } from '../ui/MediaStoragePanel';
import { useI18n } from '../../i18n/I18nContext';
import { formatRelativeTime } from '../../utils/format';
import {
  AutoPurgeBanner,
  getConversationDisplay,
  MessageComposer,
  MessageList,
} from './MessageParts';

interface MessagingViewProps {
  currentUser: UserAccount;
  users: UserAccount[];
  conversations: Conversation[];
  messages: ChatMessage[];
  purgeSummary: PurgeSummary;
  selectedConversationId: string | null;
  onSelectConversation: (conversationId: string) => void;
  onSendMessage: (
    conversationId: string,
    payload: { kind: MessageKind; text?: string; mediaUrl?: string; audioDuration?: number }
  ) => void;
  onCreateGroup: (name: string, participantIds: string[]) => void;
  onOpenChatHead: (conversationId: string) => void;
  onStartCall: (conversationId: string, mode: 'audio' | 'video') => void;
  onSimulateIncomingCall: (conversationId: string, mode: 'audio' | 'video') => void;
  onDemoAddExpiredAndPurge: (conversationId: string) => void;
}

export const MessagingView: React.FC<MessagingViewProps> = ({
  currentUser,
  users,
  conversations,
  messages,
  purgeSummary,
  selectedConversationId,
  onSelectConversation,
  onSendMessage,
  onCreateGroup,
  onOpenChatHead,
  onStartCall,
  onSimulateIncomingCall,
  onDemoAddExpiredAndPurge,
}) => {
  const { t, autoTranslate, setAutoTranslate } = useI18n();
  const [mobileShowThread, setMobileShowThread] = useState(Boolean(selectedConversationId));
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);

  const usersById = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);

  const userConversations = useMemo(() => {
    return conversations
      .filter((c) => c.type === 'general' || c.participantIds.includes(currentUser.id))
      .sort((a, b) => {
        if (a.type === 'general') return -1;
        if (b.type === 'general') return 1;
        return b.lastMessageAt - a.lastMessageAt;
      });
  }, [conversations, currentUser.id]);

  const activeConv =
    userConversations.find((c) => c.id === selectedConversationId) ?? userConversations[0];

  const activeMessages = useMemo(
    () =>
      activeConv
        ? messages
            .filter((m) => m.conversationId === activeConv.id)
            .sort((a, b) => a.timestamp - b.timestamp)
        : [],
    [messages, activeConv]
  );

  const toggleMember = (id: string) => {
    setSelectedMembers((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCreateGroupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim() || selectedMembers.length === 0) return;
    onCreateGroup(groupName.trim(), [currentUser.id, ...selectedMembers]);
    setGroupName('');
    setSelectedMembers([]);
    setShowGroupModal(false);
    setMobileShowThread(true);
  };

  const activeMeta = activeConv
    ? getConversationDisplay(activeConv, currentUser.id, usersById)
    : null;
  const isGroupConv = activeConv ? activeConv.type !== 'direct' : false;

  return (
    <div className="space-y-3">
      {/* Compact auto-purge, translation & media storage bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E5E2DC] bg-white px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#5C514B]">
          <span>
            <strong className="text-[#2C2420]">{t.autoTranslate}</strong>
          </span>
          {purgeSummary.totalPurged > 0 && (
            <span className="text-[#1F6E4A] tabular-nums">
              · {purgeSummary.totalPurged} message{purgeSummary.totalPurged > 1 ? 's' : ''} purgé{purgeSummary.totalPurged > 1 ? 's' : ''}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoTranslate(!autoTranslate)}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 font-medium transition-colors ${
              autoTranslate
                ? 'border-[#A63D32] bg-[#F7EBE9] text-[#A63D32]'
                : 'border-[#EAE1D5] bg-[#FBF7F2] text-[#5C514B] hover:text-[#2C2420]'
            }`}
          >
            <Languages className="h-3.5 w-3.5" />
            {autoTranslate ? t.autoTranslateOn : t.autoTranslate}
          </button>
          {activeConv && (
            <>
              <button
                type="button"
                onClick={() => onDemoAddExpiredAndPurge(activeConv.id)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#EAE1D5] bg-[#FBF7F2] px-2.5 font-medium text-[#5C514B] hover:text-[#2C2420]"
                title="Ajouter un message fictif de 11 jours et lancer la purge"
              >
                <Trash2 className="h-3.5 w-3.5 text-[#A15C13]" />
                {t.testPurge}
              </button>
              <button
                type="button"
                onClick={() => onSimulateIncomingCall(activeConv.id, 'video')}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#EAE1D5] bg-[#FBF7F2] px-2.5 font-medium text-[#5C514B] hover:text-[#2C2420]"
              >
                <PhoneIncoming className="h-3.5 w-3.5 text-[#1F6E4A]" />
                {t.simulateCall}
              </button>
            </>
          )}
        </div>
      </div>

      <MediaStoragePanel compact />

      {/* Main Split Messenger Container */}
      <div className="grid h-[calc(100vh-205px)] min-h-[540px] overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white md:grid-cols-12">
        {/* Conversation List */}
        <div
          className={`flex flex-col border-r border-[#EAE6DF] md:col-span-4 ${
            mobileShowThread ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className="flex items-center justify-between border-b border-[#EFECE6] px-4 py-3.5">
            <h1 className="font-display text-lg font-semibold text-[#2C2420]">
              Messagerie
            </h1>
            <button
              type="button"
              onClick={() => setShowGroupModal(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#A63D32] px-2.5 text-xs font-medium text-white hover:bg-[#8C3127]"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
              Groupe
            </button>
          </div>

          <div className="slim-scroll flex-1 overflow-y-auto p-2">
            {userConversations.map((conv) => {
              const meta = getConversationDisplay(conv, currentUser.id, usersById);
              const unread = conv.unreadBy[currentUser.id] ?? 0;
              const isSelected = activeConv?.id === conv.id;
              const lastMsg = [...messages]
                .filter((m) => m.conversationId === conv.id)
                .sort((a, b) => b.timestamp - a.timestamp)[0];

              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => {
                    onSelectConversation(conv.id);
                    setMobileShowThread(true);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors ${
                    isSelected ? 'bg-[#F7EBE9]' : 'hover:bg-[#F3F2EF]'
                  }`}
                >
                  {conv.type === 'direct' ? (
                    <Avatar user={meta.peer} size="md" showPresence />
                  ) : (
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#FBF7F2] ${
                        conv.type === 'general' ? 'bg-[#A63D32]' : 'bg-[#4A5D52]'
                      }`}
                    >
                      <Users className="h-4 w-4" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className={`truncate text-sm ${
                          unread > 0 || isSelected ? 'font-semibold text-[#2C2420]' : 'font-medium text-[#2C2420]'
                        }`}
                      >
                        {meta.title}
                      </span>
                      <span className="shrink-0 text-[10px] text-[#847871]">
                        {lastMsg ? formatRelativeTime(lastMsg.timestamp) : ''}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2">
                      <span className="truncate text-xs text-[#5C514B]">
                        {lastMsg
                          ? lastMsg.kind === 'audio'
                            ? 'Message vocal'
                            : lastMsg.kind === 'image'
                              ? 'Photo partagée'
                              : lastMsg.kind === 'video'
                                ? 'Vidéo partagée'
                                : lastMsg.text
                          : meta.subtitle}
                      </span>
                      {unread > 0 && (
                        <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#A63D32] px-1.5 text-[10px] font-bold text-white tabular-nums">
                          {unread}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Conversation Thread */}
        <div
          className={`flex flex-col md:col-span-8 ${
            mobileShowThread ? 'flex' : 'hidden md:flex'
          }`}
        >
          {activeConv && activeMeta ? (
            <>
              <div className="flex items-center justify-between gap-2 border-b border-[#EFECE6] px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMobileShowThread(false)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#5C514B] hover:bg-[#F3F2EF] md:hidden"
                    aria-label="Retour aux conversations"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  {activeConv.type === 'direct' ? (
                    <Avatar user={activeMeta.peer} size="sm" showPresence />
                  ) : (
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#FBF7F2] ${
                        activeConv.type === 'general' ? 'bg-[#A63D32]' : 'bg-[#4A5D52]'
                      }`}
                    >
                      <Users className="h-4 w-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="truncate font-display text-sm font-semibold text-[#2C2420]">
                      {activeMeta.title}
                    </div>
                    <div className="truncate text-[11px] text-[#847871]">
                      {activeMeta.subtitle}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onStartCall(activeConv.id, 'audio')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[#2C2420] hover:bg-[#F3F2EF]"
                    title={isGroupConv ? 'Appel vocal de groupe' : 'Appel vocal'}
                  >
                    <Phone className="h-4 w-4 text-[#A63D32]" />
                    <span className="hidden lg:inline">
                      {isGroupConv ? 'Vocal groupe' : 'Appel vocal'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartCall(activeConv.id, 'video')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[#2C2420] hover:bg-[#F3F2EF]"
                    title={isGroupConv ? 'Appel vidéo de groupe' : 'Appel vidéo'}
                  >
                    <Video className="h-4 w-4 text-[#A63D32]" />
                    <span className="hidden lg:inline">
                      {isGroupConv ? 'Vidéo groupe' : 'Appel vidéo'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenChatHead(activeConv.id)}
                    className="hidden h-9 w-9 items-center justify-center rounded-lg text-[#5C514B] hover:bg-[#F3F2EF] hover:text-[#2C2420] sm:flex"
                    title="Ouvrir en bulle flottante"
                    aria-label="Ouvrir en bulle flottante"
                  >
                    <PictureInPicture2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <AutoPurgeBanner />

              <MessageList
                messages={activeMessages}
                currentUserId={currentUser.id}
                usersById={usersById}
                showSenderNames={isGroupConv}
              />

              <MessageComposer
                onSend={(payload) => onSendMessage(activeConv.id, payload)}
              />
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center text-sm text-[#847871]">
              Sélectionnez une conversation.
            </div>
          )}
        </div>
      </div>

      {/* Create neighbor sub-group modal */}
      {showGroupModal && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/45 p-4"
          onClick={() => setShowGroupModal(false)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EFECE6] px-5 py-4">
              <h2 className="font-display text-lg font-semibold text-[#2C2420]">
                Nouveau groupe de voisins
              </h2>
              <button
                type="button"
                onClick={() => setShowGroupModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5C514B] hover:bg-[#F3F2EF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateGroupSubmit} className="space-y-4 p-5">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#2C2420]">
                  Nom du groupe
                </label>
                <input
                  type="text"
                  required
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="ex : 3e étage, Covoiturage, Entraide…"
                  className="h-10 w-full rounded-lg border border-[#DCD7CE] px-3.5 text-sm focus:border-[#A63D32] focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-[#2C2420]">
                  <span>Membres ({selectedMembers.length})</span>
                  <span className="font-normal text-[#847871]">Choisissez au moins 1 voisin</span>
                </div>
                <div className="slim-scroll max-h-56 space-y-1 overflow-y-auto rounded-xl border border-[#E5E2DC] p-2">
                  {users
                    .filter((u) => u.id !== currentUser.id)
                    .map((u) => {
                      const checked = selectedMembers.includes(u.id);
                      return (
                        <label
                          key={u.id}
                          className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs transition-colors ${
                            checked ? 'bg-[#F7EBE9]' : 'hover:bg-[#F3F2EF]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleMember(u.id)}
                            className="h-4 w-4 rounded accent-[#A63D32]"
                          />
                          <Avatar user={u} size="xs" />
                          <span className="min-w-0 flex-1 truncate font-medium text-[#2C2420]">
                            {u.fullName}
                          </span>
                          <span className="shrink-0 text-[#847871]">{u.apartment}</span>
                        </label>
                      );
                    })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowGroupModal(false)}
                  className="h-10 rounded-lg px-4 text-xs font-medium text-[#5C514B] hover:bg-[#F3F2EF]"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={!groupName.trim() || selectedMembers.length === 0}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#A63D32] px-4 text-xs font-semibold text-white hover:bg-[#8C3127] disabled:opacity-45"
                >
                  <Plus className="h-4 w-4" />
                  Créer le groupe
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
