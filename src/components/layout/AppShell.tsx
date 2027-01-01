import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Building2,
  HardHat,
  Home,
  LogOut,
  Menu,
  MessageCircle,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Users,
  Video,
  Wallet,
  X,
} from 'lucide-react';
import { AppView, Conversation, NotificationItem, UserAccount } from '../../types';
import { Avatar, LanguageToggle } from '../ui/Common';
import { PWAInstallButton } from '../ui/PWAComponents';
import { formatRelativeTime } from '../../utils/format';
import { useI18n } from '../../i18n/I18nContext';

interface AppShellProps {
  currentUser: UserAccount;
  users: UserAccount[];
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  onLogout: () => void;
  unreadMessagesCount: number;
  unreadNotifications: NotificationItem[];
  onMarkAllNotificationsRead: () => void;
  onNotificationClick: (notif: NotificationItem) => void;
  onOpenDirectChat: (userId: string) => void;
  onStartDirectCall: (userId: string, mode: 'audio' | 'video') => void;
  onOpenGeneralGroup: () => void;
  conversations: Conversation[];
  onOpenGroupConversation: (conversationId: string) => void;
  onCreateNewGroupShortcut: () => void;
  bubblesEnabled?: boolean;
  onToggleBubbles?: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  currentUser,
  users,
  activeView,
  onChangeView,
  onLogout,
  unreadMessagesCount,
  unreadNotifications,
  onMarkAllNotificationsRead,
  onNotificationClick,
  onOpenDirectChat,
  onStartDirectCall,
  onOpenGeneralGroup,
  conversations,
  onOpenGroupConversation,
  onCreateNewGroupShortcut,
  bubblesEnabled = true,
  onToggleBubbles,
  children,
}) => {
  const { t, lang } = useI18n();
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [contactSearch, setContactSearch] = useState('');

  useEffect(() => {
    if (!showMenu) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowMenu(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showMenu]);

  const isAdmin = currentUser.role === 'admin';

  const navItems: Array<{ id: AppView; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { id: 'feed', label: t.navFeed, icon: Home },
    { id: 'works', label: t.navWorks, icon: HardHat },
    { id: 'dues', label: t.navDues, icon: Wallet },
    { id: 'messages', label: t.navMessages, icon: MessageCircle, badge: unreadMessagesCount },
    { id: 'directory', label: t.navDirectory, icon: Users },
    ...(isAdmin ? [{ id: 'admin' as AppView, label: t.navAdmin, icon: ShieldCheck }] : []),
  ];

  const mobileTabs = navItems.slice(0, 5);

  const neighborContacts = useMemo(() => {
    const q = contactSearch.trim().toLowerCase();
    return users
      .filter((u) => u.id !== currentUser.id)
      .filter((u) =>
        q ? `${u.fullName} ${u.apartment} ${u.id}`.toLowerCase().includes(q) : true
      )
      .sort((a, b) => Number(b.isOnline) - Number(a.isOnline) || a.id.localeCompare(b.id));
  }, [users, currentUser.id, contactSearch]);

  const onlineCount = useMemo(
    () => users.filter((u) => u.id !== currentUser.id && u.isOnline).length,
    [users, currentUser.id]
  );

  const groupConversations = useMemo(
    () =>
      conversations
        .filter(
          (c) =>
            c.type === 'general' ||
            (c.type === 'group' && c.participantIds.includes(currentUser.id))
        )
        .sort((a, b) => {
          if (a.type === 'general') return -1;
          if (b.type === 'general') return 1;
          return b.lastMessageAt - a.lastMessageAt;
        }),
    [conversations, currentUser.id]
  );

  const isWideView = activeView === 'admin' || activeView === 'messages' || activeView === 'directory';

  return (
    <div className="min-h-screen bg-[#F3F2EF] text-[#2C2420]">
      {/* Fixed Facebook-inspired top navigation bar */}
      <header className="sticky top-0 z-40 h-14 border-b border-[#E5E2DC] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-3 px-3 sm:px-5">
          {/* Zone 1: Hamburger trigger + Single-line brand mark */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowNotifMenu(false);
                setShowMenu(true);
              }}
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#2C2420] transition-colors hover:bg-[#F3F2EF] xl:hidden"
              aria-label={lang === 'ar' ? 'فتح القائمة' : 'Ouvrir le menu'}
              aria-expanded={showMenu}
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => onChangeView('feed')}
              className="flex shrink-0 items-center gap-2.5 whitespace-nowrap focus-visible:outline-none"
            >
              <img
                src="/brand-logo.png"
                alt={t.brand}
                className="h-9 w-9 shrink-0 rounded-lg object-cover shadow-xs"
              />
              <span className="font-display text-lg font-semibold tracking-tight text-[#2C2420]">
                {t.brand}
              </span>
            </button>
          </div>

          {/* Zone 2: Primary icon navigation (Desktop) */}
          <nav
            className="hidden h-full items-center gap-1 lg:flex"
            aria-label="Navigation principale"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeView(item.id)}
                  className={`relative flex h-full items-center gap-2 whitespace-nowrap shrink-0 px-4 text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-[#A63D32]'
                      : 'text-[#5C514B] hover:bg-[#F3F2EF]/80 hover:text-[#2C2420]'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                  <span>{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#A63D32] px-1.5 text-[11px] font-semibold text-white tabular-nums">
                      {item.badge}
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute bottom-0 left-3 right-3 h-[2.5px] rounded-t-full bg-[#A63D32]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Actions (Lang, PWA, Notifications, Account) */}
          <div className="flex shrink-0 items-center gap-2">
            <LanguageToggle compact />
            <div className="hidden sm:block">
              <PWAInstallButton />
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowNotifMenu((prev) => !prev);
                }}
                className={`relative flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                  activeView === 'notifications' || showNotifMenu
                    ? 'bg-[#F7EBE9] text-[#A63D32]'
                    : 'bg-[#F3F2EF] text-[#2C2420] hover:bg-[#E7E4DD]'
                }`}
                aria-label="Notifications"
              >
                <Bell className="h-[18px] w-[18px]" />
                {unreadNotifications.length > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-[#A63D32] px-1 text-[10px] font-semibold text-white tabular-nums">
                    {unreadNotifications.length}
                  </span>
                )}
              </button>

              {showNotifMenu && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setShowNotifMenu(false)}
                  />
                  <div className="absolute end-0 top-12 z-40 w-[330px] max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white shadow-xl">
                    <div className="flex items-center justify-between border-b border-[#EAE6DF] px-4 py-3">
                      <span className="font-display text-sm font-semibold text-[#2C2420]">
                        {t.navNotifications}
                      </span>
                      {unreadNotifications.length > 0 && (
                        <button
                          type="button"
                          onClick={onMarkAllNotificationsRead}
                          className="text-xs font-medium text-[#A63D32] hover:underline"
                        >
                          {t.markAllRead}
                        </button>
                      )}
                    </div>
                    <div className="slim-scroll max-h-80 divide-y divide-[#F0EDE7] overflow-y-auto">
                      {unreadNotifications.length === 0 ? (
                        <div className="px-4 py-8 text-center text-xs text-[#847871]">
                          {lang === 'ar' ? 'لا توجد إشعارات جديدة.' : 'Aucune nouvelle notification.'}
                        </div>
                      ) : (
                        unreadNotifications.slice(0, 6).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              setShowNotifMenu(false);
                              onNotificationClick(n);
                            }}
                            className="block w-full px-4 py-3 text-start transition-colors hover:bg-[#FBF7F2]"
                          >
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="text-xs font-semibold text-[#2C2420]">
                                {n.title}
                              </span>
                              <span className="shrink-0 text-[11px] text-[#847871]">
                                {formatRelativeTime(n.createdAt)}
                              </span>
                            </div>
                            <p className="mt-0.5 line-clamp-2 text-xs text-[#5C514B]">
                              {n.body}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowNotifMenu(false);
                        onChangeView('notifications');
                      }}
                      className="block w-full border-t border-[#EAE6DF] bg-[#FBF7F2] px-4 py-2.5 text-center text-xs font-medium text-[#A63D32] hover:bg-[#F4EDE4]"
                    >
                      {lang === 'ar' ? 'عرض جميع الإشعارات' : 'Voir toutes les notifications'}
                    </button>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F3F2EF] text-[#5C514B] transition-colors hover:bg-[#E7E4DD] hover:text-[#2C2420]"
              title={t.logout}
              aria-label={t.logout}
            >
              <LogOut className="h-[17px] w-[17px]" />
            </button>
          </div>
        </div>
      </header>

      {/* Slide-out Hamburger Navigation Drawer */}
      {showMenu && (
        <div className="fixed inset-0 z-50 flex xl:hidden" role="dialog" aria-modal="true" aria-label={t.brand}>
          <div
            className="fixed inset-0 bg-[#241D19]/45 backdrop-blur-[1px]"
            onClick={() => setShowMenu(false)}
          />
          <aside className="relative z-10 flex h-full w-[300px] max-w-[85vw] flex-col border-e border-[#E5E2DC] bg-white shadow-2xl">
            {/* Drawer Header */}
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-[#EFECE6] px-4">
              <div className="flex items-center gap-2.5">
                <img
                  src="/brand-logo.png"
                  alt={t.brand}
                  className="h-8 w-8 shrink-0 rounded-lg object-cover"
                />
                <span className="font-display text-base font-semibold text-[#2C2420]">
                  {t.brand}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowMenu(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#5C514B] hover:bg-[#F3F2EF] hover:text-[#2C2420]"
                aria-label={lang === 'ar' ? 'إغلاق القائمة' : 'Fermer le menu'}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="slim-scroll flex-1 space-y-4 overflow-y-auto p-4">
              {/* Current User */}
              <div className="flex items-center gap-3 rounded-xl border border-[#EFECE6] bg-[#FBF7F2] p-3">
                <Avatar user={currentUser} size="md" showPresence />
                <div className="min-w-0">
                  <div className="truncate font-display text-sm font-semibold text-[#2C2420]">
                    {currentUser.fullName}
                  </div>
                  <div className="truncate text-xs text-[#847871]">
                    {currentUser.apartment}
                    {currentUser.role === 'tenant'
                      ? currentUser.floor === 0
                        ? ' · RDC'
                        : currentUser.floor === 1
                          ? ' · 1er'
                          : ` · ${currentUser.floor}e`
                      : ''}
                  </div>
                </div>
              </div>

              {/* Primary Navigation */}
              <nav className="space-y-1" aria-label={lang === 'ar' ? 'القائمة الجانبية' : 'Menu latéral'}>
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onChangeView(item.id);
                        setShowMenu(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-[#F7EBE9] text-[#A63D32]'
                          : 'text-[#5C514B] hover:bg-[#F3F2EF] hover:text-[#2C2420]'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="h-[18px] w-[18px]" />
                        {item.label}
                      </span>
                      {item.badge !== undefined && item.badge > 0 && (
                        <span className="rounded-full bg-[#A63D32] px-2 py-0.5 text-[11px] font-semibold text-white tabular-nums">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    onChangeView('notifications');
                    setShowMenu(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    activeView === 'notifications'
                      ? 'bg-[#F7EBE9] text-[#A63D32]'
                      : 'text-[#5C514B] hover:bg-[#F3F2EF] hover:text-[#2C2420]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Bell className="h-[18px] w-[18px]" />
                    {t.navNotifications}
                  </span>
                  {unreadNotifications.length > 0 && (
                    <span className="rounded-full bg-[#2C2420] px-2 py-0.5 text-[11px] font-semibold text-white tabular-nums">
                      {unreadNotifications.length}
                    </span>
                  )}
                </button>
              </nav>

              {/* Group Discussions */}
              <div className="border-t border-[#EFECE6] pt-4">
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className="text-xs font-semibold text-[#5C514B]">
                    {lang === 'ar' ? 'مجموعات النقاش' : 'Groupes de discussion'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setShowMenu(false);
                      onCreateNewGroupShortcut();
                    }}
                    className="inline-flex h-6 items-center gap-1 rounded-md bg-[#F7EBE9] px-2 text-[11px] font-medium text-[#A63D32] hover:bg-[#A63D32] hover:text-white"
                  >
                    <Plus className="h-3 w-3" />
                    <span>{lang === 'ar' ? 'جديد' : 'Nouveau'}</span>
                  </button>
                </div>
                <div className="space-y-1">
                  {groupConversations.map((group) => {
                    const unread = group.unreadBy[currentUser.id] ?? 0;
                    return (
                      <button
                        key={group.id}
                        type="button"
                        onClick={() => {
                          setShowMenu(false);
                          onOpenGroupConversation(group.id);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-start transition-colors hover:bg-[#F3F2EF]"
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#FBF7F2] ${
                            group.type === 'general' ? 'bg-[#A63D32]' : 'bg-[#4A5D52]'
                          }`}
                        >
                          <Users className="h-3.5 w-3.5" />
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-[#2C2420]">
                          {group.name}
                        </span>
                        {unread > 0 && (
                          <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#A63D32] px-1.5 text-[10px] font-semibold text-white tabular-nums">
                            {unread}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <PWAInstallButton variant="card" />
            </div>

            {/* Drawer Footer */}
            <div className="shrink-0 space-y-2 border-t border-[#EFECE6] bg-[#FDFCFA] p-4">
              {onToggleBubbles && (
                <button
                  type="button"
                  onClick={() => onToggleBubbles()}
                  className="flex h-9 w-full items-center justify-between rounded-xl border border-[#E5E2DC] bg-white px-3 text-xs font-medium text-[#2C2420] hover:bg-[#F3F2EF]"
                >
                  <span className="flex items-center gap-2">
                    <MessageCircle className="h-4 w-4 text-[#A63D32]" />
                    <span>{lang === 'ar' ? 'الفقاعة العائمة' : 'Bulle flottante'}</span>
                  </span>
                  <span
                    className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                      bubblesEnabled ? 'bg-[#A63D32] justify-end' : 'bg-[#D5CFC6] justify-start'
                    }`}
                  >
                    <span className="h-4 w-4 rounded-full bg-white shadow-xs" />
                  </span>
                </button>
              )}
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#5C514B]">
                  {lang === 'ar' ? 'اللغة' : 'Langue'}
                </span>
                <LanguageToggle compact />
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowMenu(false);
                  onLogout();
                }}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#E5E2DC] bg-white text-sm font-medium text-[#8C3127] transition-colors hover:bg-[#F7EBE9]"
              >
                <LogOut className="h-4 w-4" />
                <span>{t.logout}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Responsive 3-column Facebook layout */}
      <div className="mx-auto flex max-w-[1440px] items-start gap-5 px-3 pb-24 pt-5 sm:px-5 lg:pb-10">
        {/* Left Navigation Rail (Desktop XL) */}
        <aside className="sticky top-[76px] hidden w-[250px] shrink-0 space-y-4 xl:block">
          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-4">
            <div className="flex items-center gap-3">
              <Avatar user={currentUser} size="lg" showPresence />
              <div className="min-w-0">
                <div className="truncate font-display text-sm font-semibold text-[#2C2420]">
                  {currentUser.fullName}
                </div>
                <div className="truncate text-xs text-[#847871]">
                  {currentUser.apartment} · {currentUser.id}
                </div>
              </div>
            </div>
            <div className="mt-4 space-y-1 border-t border-[#EFECE6] pt-3">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeView(item.id)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#F7EBE9] text-[#A63D32]'
                        : 'text-[#5C514B] hover:bg-[#F3F2EF] hover:text-[#2C2420]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-[18px] w-[18px]" />
                      {item.label}
                    </span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="rounded-full bg-[#A63D32] px-2 py-0.5 text-[11px] font-semibold text-white tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => onChangeView('notifications')}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  activeView === 'notifications'
                    ? 'bg-[#F7EBE9] text-[#A63D32]'
                    : 'text-[#5C514B] hover:bg-[#F3F2EF] hover:text-[#2C2420]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Bell className="h-[18px] w-[18px]" />
                  {t.navNotifications}
                </span>
                {unreadNotifications.length > 0 && (
                  <span className="rounded-full bg-[#2C2420] px-2 py-0.5 text-[11px] font-semibold text-white tabular-nums">
                    {unreadNotifications.length}
                  </span>
                )}
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-[#EAE1D5] bg-[#FBF7F2] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#2C2420]">
              <Building2 className="h-4 w-4 text-[#A63D32]" />
              <span>{t.brand}</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#5C514B]">
              {t.tagline}. {t.purgeNoteShort}
            </p>
            <button
              type="button"
              onClick={onOpenGeneralGroup}
              className="mt-3 w-full rounded-lg border border-[#EAE1D5] bg-white px-3 py-2 text-xs font-medium text-[#2C2420] transition-colors hover:border-[#A63D32]/40 hover:text-[#A63D32]"
            >
              {t.openGeneralGroup}
            </button>
          </div>

          <PWAInstallButton variant="card" />
        </aside>

        {/* Center Main Content */}
        <main className={`min-w-0 flex-1 ${isWideView ? '' : 'mx-auto max-w-[700px]'}`}>
          {children}
        </main>

        {/* Right Sidebar: Groupes de discussion + Voisins en ligne (Messenger contacts) */}
        {!isWideView && (
          <aside className="sticky top-[76px] hidden w-[285px] shrink-0 space-y-4 lg:block">
            <div className="overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white">
              <div className="flex items-center justify-between border-b border-[#EFECE6] px-4 py-3">
                <h2 className="font-display text-sm font-semibold text-[#2C2420]">
                  {lang === 'ar' ? 'مجموعات النقاش' : 'Groupes de discussion'}
                </h2>
                <button
                  type="button"
                  onClick={onCreateNewGroupShortcut}
                  className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#F7EBE9] px-2 text-[11px] font-medium text-[#A63D32] transition-colors hover:bg-[#A63D32] hover:text-white"
                  title={lang === 'ar' ? 'إنشاء مجموعة جديدة' : 'Créer un groupe'}
                >
                  <Plus className="h-3 w-3" />
                  <span>{lang === 'ar' ? 'جديد' : 'Nouveau'}</span>
                </button>
              </div>
              <div className="slim-scroll max-h-56 divide-y divide-[#F5F2EC] overflow-y-auto px-2 py-1.5">
                {groupConversations.map((group) => {
                  const unread = group.unreadBy[currentUser.id] ?? 0;
                  return (
                    <button
                      key={group.id}
                      type="button"
                      onClick={() => onOpenGroupConversation(group.id)}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-start transition-colors hover:bg-[#F3F2EF]"
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#FBF7F2] ${
                          group.type === 'general' ? 'bg-[#A63D32]' : 'bg-[#4A5D52]'
                        }`}
                      >
                        <Users className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13px] font-medium text-[#2C2420]">
                          {group.name}
                        </div>
                        <div className="truncate text-[11px] text-[#847871] tabular-nums">
                          {group.participantIds.length}{' '}
                          {lang === 'ar' ? 'عضواً' : 'membres'}
                        </div>
                      </div>
                      {unread > 0 && (
                        <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#A63D32] px-1.5 text-[10px] font-semibold text-white tabular-nums">
                          {unread}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex max-h-[calc(100vh-320px)] flex-col overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white">
              <div className="border-b border-[#EFECE6] px-4 py-3.5">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-sm font-semibold text-[#2C2420]">
                    {t.neighbors}
                  </h2>
                  <span className="text-xs text-[#847871] tabular-nums">
                    {onlineCount} {t.online.toLowerCase()}
                  </span>
                </div>
                <div className="relative mt-2.5">
                  <Search className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#847871]" />
                  <input
                    type="search"
                    value={contactSearch}
                    onChange={(e) => setContactSearch(e.target.value)}
                    placeholder={t.searchNeighbor}
                    className="h-9 w-full rounded-lg bg-[#F3F2EF] ps-8 pe-3 text-xs text-[#2C2420] placeholder:text-[#847871] focus:outline-none focus:ring-2 focus:ring-[#A63D32]/20"
                  />
                </div>
              </div>

              <div className="slim-scroll flex-1 overflow-y-auto px-2 py-2">
                {neighborContacts.slice(0, 22).map((neighbor) => (
                  <div
                    key={neighbor.id}
                    className="group flex items-center gap-2.5 rounded-xl px-2 py-2 transition-colors hover:bg-[#F3F2EF]"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenDirectChat(neighbor.id)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-start"
                    >
                      <Avatar user={neighbor} size="sm" showPresence />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13px] font-medium text-[#2C2420]">
                          {neighbor.fullName}
                        </div>
                        <div className="truncate text-[11px] text-[#847871]">
                          {neighbor.apartment} · {neighbor.isOnline ? t.online : t.offline}
                        </div>
                      </div>
                    </button>
                    <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                      <button
                        type="button"
                        onClick={() => onStartDirectCall(neighbor.id, 'audio')}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-[#5C514B] hover:bg-white hover:text-[#A63D32]"
                        title={t.voiceCall}
                        aria-label={`${t.voiceCall} ${neighbor.fullName}`}
                      >
                        <Phone className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onStartDirectCall(neighbor.id, 'video')}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-[#5C514B] hover:bg-white hover:text-[#A63D32]"
                        title={t.videoCall}
                        aria-label={`${t.videoCall} ${neighbor.fullName}`}
                      >
                        <Video className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => onChangeView('directory')}
                  className="mt-1 w-full rounded-lg px-3 py-2 text-center text-xs font-medium text-[#A63D32] hover:bg-[#F7EBE9]"
                >
                  {t.seeAllNeighbors} {lang === 'ar' ? '' : ''}
                </button>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Mobile Bottom Thumb Bar (keeps sticky chrome <= 15% of viewport) */}
      <nav
        aria-label="Navigation mobile"
        className="pb-safe fixed bottom-0 left-0 right-0 z-40 border-t border-[#E5E2DC] bg-white/95 backdrop-blur-md lg:hidden"
      >
        <div className={`grid h-14 items-center ${isAdmin ? 'grid-cols-6' : 'grid-cols-5'}`}>
          {(isAdmin ? navItems : mobileTabs).map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                className={`relative flex h-full min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                  isActive ? 'text-[#A63D32]' : 'text-[#5C514B]'
                }`}
              >
                <div className="relative">
                  <Icon className="h-[19px] w-[19px]" />
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#A63D32] px-1 text-[9px] font-bold text-white tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="truncate max-w-[64px]">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
