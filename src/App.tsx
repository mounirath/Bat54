import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Info, MessageCircle } from 'lucide-react';
import { useI18n } from './i18n/I18nContext';
import {
  ActiveCallState,
  AppDatabase,
  AppView,
  BuildingWork,
  ChatHeadState,
  CommentItem,
  FeedPost,
  FeeCampaign,
  MessageKind,
  NotificationItem,
  PaymentStatus,
  ReactionType,
  UserAccount,
  WorkStatus,
} from './types';
import {
  loadSessionUserId,
  purgeExpiredMessages,
  repository,
  saveSessionUserId,
} from './data/repository';
import { purgeExpiredMedia } from './data/mediaStorage';
import { AUTO_PURGE_MS, uid } from './utils/format';
import { LoginScreen } from './components/auth/LoginScreen';
import { AppShell } from './components/layout/AppShell';
import { FeedView } from './components/feed/FeedView';
import { WorksView } from './components/works/WorksView';
import { DuesView } from './components/dues/DuesView';
import { NotificationsView } from './components/notifications/NotificationsView';
import { MessagingView } from './components/messaging/MessagingView';
import { ChatHeadsDock } from './components/messaging/ChatHeadsDock';
import { CallOverlay } from './components/calls/CallOverlay';
import { DirectoryView } from './components/directory/DirectoryView';
import { AdminDashboardView } from './components/admin/AdminDashboardView';
import { OfflineIndicator } from './components/ui/PWAComponents';
import { getConversationDisplay } from './components/messaging/MessageParts';

function appendComment(
  comments: CommentItem[],
  parentId: string | undefined,
  newComment: CommentItem
): CommentItem[] {
  if (!parentId) return [...comments, newComment];
  return comments.map((c) => {
    if (c.id === parentId) {
      return { ...c, replies: [...c.replies, newComment] };
    }
    if (c.replies.length > 0) {
      return { ...c, replies: appendComment(c.replies, parentId, newComment) };
    }
    return c;
  });
}

function toggleLikeInComments(
  comments: CommentItem[],
  commentId: string,
  userId: string
): CommentItem[] {
  return comments.map((c) => {
    if (c.id === commentId) {
      const has = c.likes.includes(userId);
      return {
        ...c,
        likes: has ? c.likes.filter((id) => id !== userId) : [...c.likes, userId],
      };
    }
    if (c.replies.length > 0) {
      return { ...c, replies: toggleLikeInComments(c.replies, commentId, userId) };
    }
    return c;
  });
}

export default function App() {
  const [db, setDb] = useState<AppDatabase>(() => {
    const loaded = repository.load();
    const { db: cleaned, purgedCount } = purgeExpiredMessages(loaded);
    if (purgedCount > 0) {
      repository.save(cleaned);
    }
    return cleaned;
  });

  const [sessionUserId, setSessionUserId] = useState<string | null>(() => loadSessionUserId());
  const [activeView, setActiveView] = useState<AppView>('feed');
  const [adminTab, setAdminTab] = useState<'finance' | 'works' | 'tenants'>('finance');
  const { lang } = useI18n();
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>('conv_general');
  const [openCreateGroupSignal, setOpenCreateGroupSignal] = useState(0);
  const [chatHeads, setChatHeads] = useState<ChatHeadState[]>([]);
  const [bubblePermission, setBubblePermission] = useState<'ask' | 'granted' | 'denied'>(() => {
    try {
      const saved = window.localStorage.getItem('batiment54_bubble_perm_v1');
      return saved === 'granted' || saved === 'denied' ? saved : 'ask';
    } catch {
      return 'ask';
    }
  });
  const [activeCall, setActiveCall] = useState<ActiveCallState | null>(null);
  const [toast, setToast] = useState<{ text: string; tone?: 'info' | 'ok' } | null>(null);

  const showToast = useCallback((text: string, tone: 'info' | 'ok' = 'info') => {
    setToast({ text, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Show startup auto-purge demo banner if the initial expired demo message was just purged
  useEffect(() => {
    if (db.purgeSummary.lastBatchCount > 0 && db.purgeSummary.lastBatchNote) {
      showToast(db.purgeSummary.lastBatchNote, 'info');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist DB changes to localStorage
  useEffect(() => {
    repository.save(db);
  }, [db]);

  // Run 10-day IndexedDB media purge on app startup
  useEffect(() => {
    purgeExpiredMedia().then(({ deletedCount }) => {
      if (deletedCount > 0) {
        showToast(
          `${deletedCount} fichier${deletedCount > 1 ? 's' : ''} média (photo/vidéo/audio) de plus de 10 jours supprimé${deletedCount > 1 ? 's' : ''} automatiquement.`,
          'info'
        );
      }
    });
  }, [showToast]);

  // Periodic 10-day message & media auto-purge check every 60 seconds
  useEffect(() => {
    const interval = window.setInterval(() => {
      setDb((prev) => {
        const { db: cleaned, purgedCount } = purgeExpiredMessages(prev);
        if (purgedCount > 0) {
          showToast(
            `${purgedCount} message${purgedCount > 1 ? 's' : ''} de plus de 10 jours supprimé${purgedCount > 1 ? 's' : ''} automatiquement.`,
            'info'
          );
          return cleaned;
        }
        return prev;
      });
      purgeExpiredMedia();
    }, 60_000);
    return () => window.clearInterval(interval);
  }, [showToast]);

  const currentUser = useMemo(
    () => db.users.find((u) => u.id === sessionUserId) ?? null,
    [db.users, sessionUserId]
  );

  const usersById = useMemo(() => new Map(db.users.map((u) => [u.id, u])), [db.users]);

  const unreadMessagesCount = useMemo(() => {
    if (!currentUser) return 0;
    return db.conversations
      .filter((c) => c.type === 'general' || c.participantIds.includes(currentUser.id))
      .reduce((sum, c) => sum + (c.unreadBy[currentUser.id] ?? 0), 0);
  }, [db.conversations, currentUser]);

  const userNotifications = useMemo(() => {
    if (!currentUser) return [];
    return db.notifications
      .filter((n) => n.userId === 'all' || n.userId === currentUser.id)
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [db.notifications, currentUser]);

  const unreadNotifications = useMemo(() => {
    if (!currentUser) return [];
    return userNotifications.filter((n) => !n.readBy.includes(currentUser.id));
  }, [userNotifications, currentUser]);

  const handleLogin = (userId: string, password: string) => {
    const found = db.users.find((u) => u.id.toLowerCase() === userId);
    if (!found || found.password !== password) {
      return { ok: false, error: 'Identifiant ou mot de passe incorrect.' };
    }
    setSessionUserId(found.id);
    saveSessionUserId(found.id);
    setActiveView('feed');
    if (bubblePermission === 'granted') {
      setChatHeads([{ conversationId: 'conv_general', minimized: true }]);
    }
    return { ok: true };
  };

  // Ensure initial general bubble is shown automatically when returning with granted permission
  useEffect(() => {
    if (currentUser && bubblePermission === 'granted' && chatHeads.length === 0) {
      setChatHeads([{ conversationId: 'conv_general', minimized: true }]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id, bubblePermission]);

  const handleGrantBubblePermission = async () => {
    setBubblePermission('granted');
    try {
      window.localStorage.setItem('batiment54_bubble_perm_v1', 'granted');
    } catch {
      // ignore
    }
    setChatHeads((prev) =>
      prev.length > 0 ? prev : [{ conversationId: 'conv_general', minimized: true }]
    );
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        // ignore denied/unsupported
      }
    }
    showToast(
      lang === 'ar'
        ? 'تم تفعيل الفقاعة العائمة. اضغط مطولاً عليها لإغلاقها.'
        : 'Bulle flottante activée. Appuyez longtemps dessus pour la fermer.',
      'ok'
    );
  };

  const handleDenyBubblePermission = () => {
    setBubblePermission('denied');
    try {
      window.localStorage.setItem('batiment54_bubble_perm_v1', 'denied');
    } catch {
      // ignore
    }
    setChatHeads([]);
  };

  const handleToggleBubbles = () => {
    if (bubblePermission === 'granted') {
      handleDenyBubblePermission();
      showToast(lang === 'ar' ? 'تم إخفاء الفقاعة العائمة.' : 'Bulle flottante désactivée.', 'info');
    } else {
      void handleGrantBubblePermission();
    }
  };

  const handleLogout = () => {
    setSessionUserId(null);
    saveSessionUserId(null);
    setChatHeads([]);
    setActiveCall(null);
  };

  const markConversationRead = useCallback((conversationId: string, userId: string) => {
    setDb((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id === conversationId
          ? { ...c, unreadBy: { ...c.unreadBy, [userId]: 0 } }
          : c
      ),
    }));
  }, []);

  const ensureDirectConversation = useCallback(
    (peerId: string): string => {
      if (!currentUser) return 'conv_general';
      const existing = db.conversations.find(
        (c) =>
          c.type === 'direct' &&
          c.participantIds.includes(currentUser.id) &&
          c.participantIds.includes(peerId)
      );
      if (existing) return existing.id;

      const newId = uid('conv_dm');
      setDb((prev) => ({
        ...prev,
        conversations: [
          ...prev.conversations,
          {
            id: newId,
            type: 'direct',
            name: 'Conversation directe',
            participantIds: [currentUser.id, peerId],
            createdBy: currentUser.id,
            createdAt: Date.now(),
            lastMessageAt: Date.now(),
            unreadBy: { [currentUser.id]: 0, [peerId]: 0 },
          },
        ],
      }));
      return newId;
    },
    [currentUser, db.conversations]
  );

  const openChatHead = useCallback(
    (conversationId: string) => {
      if (!currentUser) return;
      markConversationRead(conversationId, currentUser.id);
      setChatHeads((prev) => {
        const exists = prev.find((h) => h.conversationId === conversationId);
        if (exists) {
          return prev.map((h) =>
            h.conversationId === conversationId ? { ...h, minimized: false } : h
          );
        }
        return [...prev.slice(-3), { conversationId, minimized: false }];
      });
    },
    [currentUser, markConversationRead]
  );

  const handleOpenDirectChat = useCallback(
    (peerId: string) => {
      const convId = ensureDirectConversation(peerId);
      setSelectedConversationId(convId);
      if (window.innerWidth < 768) {
        setActiveView('messages');
      } else {
        openChatHead(convId);
      }
    },
    [ensureDirectConversation, openChatHead]
  );

  const handleCreatePost = (
    payload: Omit<FeedPost, 'id' | 'createdAt' | 'reactions' | 'comments'>
  ) => {
    const newPost: FeedPost = {
      ...payload,
      id: uid('post'),
      createdAt: Date.now(),
      reactions: { like: [], solidarity: [], useful: [], bravo: [] },
      comments: [],
    };
    setDb((prev) => ({
      ...prev,
      posts: [newPost, ...prev.posts],
      notifications:
        payload.category === 'official'
          ? [
              {
                id: uid('notif'),
                userId: 'all',
                title: 'Nouvelle annonce officielle',
                body: payload.title ?? payload.content.slice(0, 90),
                category: 'official',
                createdAt: Date.now(),
                readBy: [payload.authorId],
                targetView: 'feed',
                targetId: newPost.id,
              },
              ...prev.notifications,
            ]
          : prev.notifications,
    }));
    showToast('Publication partagée dans le fil d’actualité.', 'ok');
  };

  const handleToggleReaction = (postId: string, reaction: ReactionType) => {
    if (!currentUser) return;
    setDb((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => {
        if (p.id !== postId) return p;
        const already = p.reactions[reaction].includes(currentUser.id);
        const cleaned = (Object.keys(p.reactions) as ReactionType[]).reduce(
          (acc, k) => ({
            ...acc,
            [k]: p.reactions[k].filter((id) => id !== currentUser.id),
          }),
          {} as Record<ReactionType, string[]>
        );
        if (!already) {
          cleaned[reaction] = [...cleaned[reaction], currentUser.id];
        }
        return { ...p, reactions: cleaned };
      }),
    }));
  };

  const handleAddComment = (postId: string, content: string, parentCommentId?: string) => {
    if (!currentUser) return;
    const comment: CommentItem = {
      id: uid('cmt'),
      authorId: currentUser.id,
      content,
      createdAt: Date.now(),
      likes: [],
      replies: [],
    };
    setDb((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId
          ? { ...p, comments: appendComment(p.comments, parentCommentId, comment) }
          : p
      ),
    }));
  };

  const handleToggleCommentLike = (postId: string, commentId: string) => {
    if (!currentUser) return;
    setDb((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId
          ? { ...p, comments: toggleLikeInComments(p.comments, commentId, currentUser.id) }
          : p
      ),
    }));
  };

  const handleTogglePinPost = (postId: string) => {
    setDb((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => (p.id === postId ? { ...p, pinned: !p.pinned } : p)),
    }));
  };

  const handleDeletePost = (postId: string) => {
    setDb((prev) => ({
      ...prev,
      posts: prev.posts.filter((p) => p.id !== postId),
    }));
    showToast('Publication supprimée.', 'info');
  };

  const handleSendMessage = (
    conversationId: string,
    payload: { kind: MessageKind; text?: string; mediaUrl?: string; audioDuration?: number }
  ) => {
    if (!currentUser) return;
    const now = Date.now();
    setDb((prev) => ({
      ...prev,
      messages: [
        ...prev.messages,
        {
          id: uid('msg'),
          conversationId,
          senderId: currentUser.id,
          kind: payload.kind,
          text: payload.text,
          mediaUrl: payload.mediaUrl,
          audioDuration: payload.audioDuration,
          timestamp: now,
        },
      ],
      conversations: prev.conversations.map((c) =>
        c.id === conversationId
          ? { ...c, lastMessageAt: now, unreadBy: { ...c.unreadBy, [currentUser.id]: 0 } }
          : c
      ),
    }));
  };

  const handleCreateGroup = (name: string, participantIds: string[], description?: string) => {
    if (!currentUser) return;
    const newId = uid('conv_grp');
    const uniqueIds = Array.from(new Set(participantIds));
    setDb((prev) => ({
      ...prev,
      conversations: [
        ...prev.conversations,
        {
          id: newId,
          type: 'group',
          name,
          description: description || `Sous-groupe créé par ${currentUser.fullName}`,
          participantIds: uniqueIds,
          createdBy: currentUser.id,
          createdAt: Date.now(),
          lastMessageAt: Date.now(),
          unreadBy: { [currentUser.id]: 0 },
        },
      ],
    }));
    setSelectedConversationId(newId);
    showToast(`Groupe « ${name} » créé.`, 'ok');
  };

  const handleAddGroupMembers = (conversationId: string, memberIds: string[]) => {
    if (memberIds.length === 0) return;
    setDb((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              participantIds: Array.from(new Set([...c.participantIds, ...memberIds])),
            }
          : c
      ),
    }));
    showToast(
      `${memberIds.length} voisin${memberIds.length > 1 ? 's' : ''} ajouté${memberIds.length > 1 ? 's' : ''} au groupe.`,
      'ok'
    );
  };

  const handleRemoveGroupMember = (conversationId: string, memberId: string) => {
    setDb((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              participantIds: c.participantIds.filter((id) => id !== memberId),
            }
          : c
      ),
    }));
    showToast('Membre retiré du groupe.', 'info');
  };

  const handleRenameGroup = (conversationId: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    setDb((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id === conversationId ? { ...c, name: trimmed } : c
      ),
    }));
    showToast(`Groupe renommé en « ${trimmed} ».`, 'ok');
  };

  const handleLeaveGroup = (conversationId: string) => {
    if (!currentUser) return;
    setDb((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              participantIds: c.participantIds.filter((id) => id !== currentUser.id),
            }
          : c
      ),
    }));
    setChatHeads((prev) => prev.filter((h) => h.conversationId !== conversationId));
    setSelectedConversationId('conv_general');
    showToast('Vous avez quitté le groupe.', 'info');
  };

  const handleDemoAddExpiredAndPurge = (conversationId: string) => {
    if (!currentUser) return;
    const expiredTimestamp = Date.now() - AUTO_PURGE_MS - 24 * 60 * 60 * 1000;
    setDb((prev) => {
      const withExpired: AppDatabase = {
        ...prev,
        messages: [
          ...prev.messages,
          {
            id: uid('msg_exp'),
            conversationId,
            senderId: currentUser.id,
            kind: 'text',
            text: 'Message de test âgé de 11 jours.',
            timestamp: expiredTimestamp,
            isDemoExpired: true,
          },
        ],
      };
      const { db: cleaned, purgedCount } = purgeExpiredMessages(withExpired);
      if (purgedCount > 0) {
        showToast(
          `Purge exécutée : ${purgedCount} message âgé de 11 jours a été supprimé automatiquement.`,
          'ok'
        );
      }
      return cleaned;
    });
  };

  const startCallForConversation = (
    conversationId: string,
    mode: 'audio' | 'video',
    incoming = false
  ) => {
    if (!currentUser) return;
    const conv = db.conversations.find((c) => c.id === conversationId);
    if (!conv) return;
    const meta = getConversationDisplay(conv, currentUser.id, usersById);
    const isGroup = conv.type !== 'direct';

    const others = conv.participantIds
      .filter((id) => id !== currentUser.id)
      .slice(0, isGroup ? 5 : 1);
    const callerId = others[0] ?? 'appt02';
    const participantIds = [currentUser.id, ...others];

    setActiveCall({
      id: uid('call'),
      conversationId,
      title: meta.title,
      mode,
      isGroup,
      status: incoming ? 'incoming' : 'connected',
      startedAt: Date.now(),
      callerId: incoming ? callerId : currentUser.id,
      participantIds,
      activeSpeakerId: callerId,
      micMuted: false,
      cameraOff: mode === 'audio',
      speakerOn: true,
    });
  };

  const handleStartDirectCall = (userId: string, mode: 'audio' | 'video') => {
    const convId = ensureDirectConversation(userId);
    const peer = usersById.get(userId);
    if (!currentUser || !peer) return;
    setActiveCall({
      id: uid('call'),
      conversationId: convId,
      title: peer.fullName,
      mode,
      isGroup: false,
      status: 'connected',
      startedAt: Date.now(),
      callerId: currentUser.id,
      participantIds: [currentUser.id, peer.id],
      activeSpeakerId: peer.id,
      micMuted: false,
      cameraOff: mode === 'audio',
      speakerOn: true,
    });
  };

  const handleCreateCampaign = (campData: Omit<FeeCampaign, 'id' | 'createdAt'>) => {
    const campaign: FeeCampaign = {
      ...campData,
      id: uid('camp'),
      createdAt: Date.now(),
    };
    const tenants = db.users.filter((u) => u.role === 'tenant');
    const newPayments = tenants.map((t) => ({
      id: `pay_${campaign.id}_${t.id}`,
      campaignId: campaign.id,
      tenantId: t.id,
      amount: campaign.amount,
      status: 'pending' as PaymentStatus,
    }));
    const notif: NotificationItem = {
      id: uid('notif'),
      userId: 'all',
      title: 'Nouvelle cotisation appelée',
      body: `${campaign.title} (${campaign.amount} DA) — échéance le ${campaign.dueDate}.`,
      category: 'payment',
      createdAt: Date.now(),
      readBy: ['admin54'],
      targetView: 'dues',
    };
    setDb((prev) => ({
      ...prev,
      campaigns: [campaign, ...prev.campaigns],
      payments: [...newPayments, ...prev.payments],
      notifications: [notif, ...prev.notifications],
    }));
  };

  const handleUpdatePayment = (paymentId: string, status: PaymentStatus, paidAt?: string) => {
    setDb((prev) => ({
      ...prev,
      payments: prev.payments.map((p) =>
        p.id === paymentId ? { ...p, status, paidAt } : p
      ),
    }));
  };

  const handleCreateWork = (workData: Omit<BuildingWork, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = Date.now();
    const newWork: BuildingWork = {
      ...workData,
      id: uid('work'),
      createdAt: now,
      updatedAt: now,
    };
    const workPost: FeedPost = {
      id: uid('post_w'),
      authorId: currentUser?.id ?? 'admin54',
      category: 'works',
      title: `Travaux : ${newWork.title}`,
      content: newWork.description,
      media: newWork.media,
      pinned: false,
      createdAt: now,
      reactions: { like: [], solidarity: [], useful: [], bravo: [] },
      comments: [],
    };
    setDb((prev) => ({
      ...prev,
      works: [newWork, ...prev.works],
      posts: [workPost, ...prev.posts],
      notifications: [
        {
          id: uid('notif'),
          userId: 'all',
          title: 'Nouveaux travaux programmés',
          body: newWork.title,
          category: 'works',
          createdAt: now,
          readBy: ['admin54'],
          targetView: 'works',
        },
        ...prev.notifications,
      ],
    }));
  };

  const handleUpdateWorkStatus = (workId: string, status: WorkStatus, progress: number) => {
    setDb((prev) => ({
      ...prev,
      works: prev.works.map((w) =>
        w.id === workId ? { ...w, status, progress, updatedAt: Date.now() } : w
      ),
    }));
    showToast('Statut du chantier mis à jour.', 'ok');
  };

  const handleUpdateTenant = (
    userId: string,
    patch: Partial<Pick<UserAccount, 'fullName' | 'phone' | 'email' | 'floor'>>
  ) => {
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, ...patch } : u)),
    }));
  };

  const handleResetPassword = (userId: string, newPassword: string) => {
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, password: newPassword } : u)),
    }));
  };

  const handleMarkAllNotificationsRead = () => {
    if (!currentUser) return;
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.readBy.includes(currentUser.id)
          ? n
          : { ...n, readBy: [...n.readBy, currentUser.id] }
      ),
    }));
  };

  const handleOpenNotification = (notif: NotificationItem) => {
    if (!currentUser) return;
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === notif.id && !n.readBy.includes(currentUser.id)
          ? { ...n, readBy: [...n.readBy, currentUser.id] }
          : n
      ),
    }));
    if (notif.targetView) {
      setActiveView(notif.targetView);
      if (notif.targetView === 'messages' && notif.targetId) {
        setSelectedConversationId(notif.targetId);
      }
    }
  };

  if (!currentUser) {
    return (
      <>
        <LoginScreen onLogin={handleLogin} />
        <OfflineIndicator />
      </>
    );
  }

  return (
    <>
      <AppShell
        currentUser={currentUser}
        users={db.users}
        activeView={activeView}
        onChangeView={(v) => {
          setActiveView(v);
          if (v === 'messages' && selectedConversationId) {
            markConversationRead(selectedConversationId, currentUser.id);
          }
        }}
        onLogout={handleLogout}
        unreadMessagesCount={unreadMessagesCount}
        unreadNotifications={unreadNotifications}
        onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
        onNotificationClick={handleOpenNotification}
        onOpenDirectChat={handleOpenDirectChat}
        onStartDirectCall={handleStartDirectCall}
        onOpenGeneralGroup={() => {
          setSelectedConversationId('conv_general');
          if (window.innerWidth < 768) {
            setActiveView('messages');
          } else {
            openChatHead('conv_general');
          }
        }}
        conversations={db.conversations}
        onOpenGroupConversation={(conversationId) => {
          setSelectedConversationId(conversationId);
          markConversationRead(conversationId, currentUser.id);
          if (window.innerWidth < 768) {
            setActiveView('messages');
          } else {
            openChatHead(conversationId);
          }
        }}
        onCreateNewGroupShortcut={() => {
          setActiveView('messages');
          setOpenCreateGroupSignal((prev) => prev + 1);
        }}
        bubblesEnabled={bubblePermission === 'granted'}
        onToggleBubbles={handleToggleBubbles}
      >
        {activeView === 'feed' && (
          <FeedView
            currentUser={currentUser}
            users={db.users}
            posts={db.posts}
            onCreatePost={handleCreatePost}
            onToggleReaction={handleToggleReaction}
            onAddComment={handleAddComment}
            onToggleCommentLike={handleToggleCommentLike}
            onTogglePinPost={handleTogglePinPost}
            onDeletePost={handleDeletePost}
            onOpenDirectChat={handleOpenDirectChat}
          />
        )}

        {activeView === 'works' && (
          <WorksView
            works={db.works}
            isAdmin={currentUser.role === 'admin'}
            onUpdateStatus={handleUpdateWorkStatus}
            onGoToAdminWorks={() => {
              setAdminTab('works');
              setActiveView('admin');
            }}
          />
        )}

        {activeView === 'dues' && (
          <DuesView
            currentUser={currentUser}
            campaigns={db.campaigns}
            payments={db.payments}
            onGoToAdminFinance={() => {
              setAdminTab('finance');
              setActiveView('admin');
            }}
          />
        )}

        {activeView === 'messages' && (
          <MessagingView
            currentUser={currentUser}
            users={db.users}
            conversations={db.conversations}
            messages={db.messages}
            purgeSummary={db.purgeSummary}
            selectedConversationId={selectedConversationId}
            openCreateGroupSignal={openCreateGroupSignal}
            onSelectConversation={(id) => {
              setSelectedConversationId(id);
              markConversationRead(id, currentUser.id);
            }}
            onSendMessage={handleSendMessage}
            onCreateGroup={handleCreateGroup}
            onAddGroupMembers={handleAddGroupMembers}
            onRemoveGroupMember={handleRemoveGroupMember}
            onRenameGroup={handleRenameGroup}
            onLeaveGroup={handleLeaveGroup}
            onOpenChatHead={(id) => openChatHead(id)}
            onStartCall={(id, mode) => startCallForConversation(id, mode, false)}
            onSimulateIncomingCall={(id, mode) => startCallForConversation(id, mode, true)}
            onDemoAddExpiredAndPurge={handleDemoAddExpiredAndPurge}
          />
        )}

        {activeView === 'directory' && (
          <DirectoryView
            currentUser={currentUser}
            users={db.users}
            onOpenDirectChat={handleOpenDirectChat}
            onStartDirectCall={handleStartDirectCall}
          />
        )}

        {activeView === 'notifications' && (
          <NotificationsView
            currentUserId={currentUser.id}
            notifications={userNotifications}
            onMarkAllRead={handleMarkAllNotificationsRead}
            onOpenNotification={handleOpenNotification}
          />
        )}

        {activeView === 'admin' && currentUser.role === 'admin' && (
          <AdminDashboardView
            initialTab={adminTab}
            users={db.users}
            works={db.works}
            campaigns={db.campaigns}
            payments={db.payments}
            onCreateCampaign={handleCreateCampaign}
            onUpdatePayment={handleUpdatePayment}
            onCreateWork={handleCreateWork}
            onUpdateWorkStatus={handleUpdateWorkStatus}
            onPublishOfficialNotice={(title, content, pinned) => {
              handleCreatePost({
                authorId: currentUser.id,
                category: 'official',
                title,
                content,
                media: [],
                pinned,
              });
            }}
            onUpdateTenant={handleUpdateTenant}
            onResetPassword={handleResetPassword}
          />
        )}
      </AppShell>

      {/* Messenger Floating Chat Heads (visible outside full MessagingView) */}
      {activeView !== 'messages' && bubblePermission !== 'denied' && (
        <ChatHeadsDock
          currentUser={currentUser}
          users={db.users}
          conversations={db.conversations}
          messages={db.messages}
          chatHeads={chatHeads}
          onToggleMinimize={(id) => {
            markConversationRead(id, currentUser.id);
            setChatHeads((prev) =>
              prev.map((h) =>
                h.conversationId === id ? { ...h, minimized: !h.minimized } : h
              )
            );
          }}
          onCloseHead={(id) => {
            setChatHeads((prev) => prev.filter((h) => h.conversationId !== id));
            showToast(
              lang === 'ar'
                ? 'تم إغلاق الفقاعة العائمة.'
                : 'Bulle flottante fermée (réactivable depuis le menu).',
              'info'
            );
          }}
          onSendMessage={handleSendMessage}
          onStartCall={(id, mode) => startCallForConversation(id, mode, false)}
          onOpenInbox={(id) => {
            setSelectedConversationId(id);
            markConversationRead(id, currentUser.id);
            setActiveView('messages');
          }}
        />
      )}

      {/* Voice & Video Call Overlay */}
      {activeCall && (
        <CallOverlay
          call={activeCall}
          currentUser={currentUser}
          users={db.users}
          onAccept={() =>
            setActiveCall((prev) =>
              prev ? { ...prev, status: 'connected', startedAt: Date.now() } : null
            )
          }
          onHangup={() => setActiveCall(null)}
          onToggleMic={() =>
            setActiveCall((prev) => (prev ? { ...prev, micMuted: !prev.micMuted } : null))
          }
          onToggleCamera={() =>
            setActiveCall((prev) => (prev ? { ...prev, cameraOff: !prev.cameraOff } : null))
          }
          onToggleSpeaker={() =>
            setActiveCall((prev) => (prev ? { ...prev, speakerOn: !prev.speakerOn } : null))
          }
          onInviteUser={(userId) =>
            setActiveCall((prev) =>
              prev && !prev.participantIds.includes(userId)
                ? { ...prev, isGroup: true, participantIds: [...prev.participantIds, userId] }
                : prev
            )
          }
          onSetActiveSpeaker={(userId) =>
            setActiveCall((prev) => (prev ? { ...prev, activeSpeakerId: userId } : null))
          }
        />
      )}

      {/* Floating Bubble Permission Prompt on First Startup */}
      {bubblePermission === 'ask' && (
        <div
          className="fixed inset-0 z-[75] flex items-end justify-center bg-[#241D19]/45 p-4 backdrop-blur-[1px] sm:items-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-2xl">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F7EBE9] text-[#A63D32]">
                <MessageCircle className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-base font-semibold text-[#2C2420]">
                  {lang === 'ar' ? 'تفعيل فقاعة المحادثة العائمة؟' : 'Activer la bulle flottante ?'}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#5C514B]">
                  {lang === 'ar'
                    ? 'تظهر فقاعة سريعة للوصول إلى محادثات الجيران فوق الشاشة. يمكنك إغلاقها في أي وقت بالضغط المطوّل عليها.'
                    : 'Affiche une bulle rapide pour répondre à vos voisins sans quitter votre page. Appuyez longtemps sur la bulle pour la fermer.'}
                </p>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleDenyBubblePermission}
                className="h-9 rounded-lg px-3.5 text-xs font-medium text-[#5C514B] hover:bg-[#F3F2EF]"
              >
                {lang === 'ar' ? 'لاحقاً' : 'Plus tard'}
              </button>
              <button
                type="button"
                onClick={() => void handleGrantBubblePermission()}
                className="h-9 rounded-lg bg-[#A63D32] px-4 text-xs font-semibold text-white hover:bg-[#8C3127]"
              >
                {lang === 'ar' ? 'السماح وتفعيل' : 'Autoriser'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Feedback */}
      {toast && (
        <div className="fixed left-1/2 top-16 z-[80] flex -translate-x-1/2 items-center gap-2 rounded-xl border border-[#E5E2DC] bg-[#2C2420] px-4 py-2.5 text-xs font-medium text-[#FBF7F2] shadow-xl">
          {toast.tone === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#6BC59A]" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-[#E5B07A]" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      <OfflineIndicator />
    </>
  );
}
