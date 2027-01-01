import React from 'react';
import { Bell, CheckCheck, HardHat, Megaphone, MessageCircle, Wallet } from 'lucide-react';
import { NotificationItem } from '../../types';
import { useI18n } from '../../i18n/I18nContext';
import { formatRelativeTime } from '../../utils/format';

interface NotificationsViewProps {
  currentUserId: string;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onOpenNotification: (notif: NotificationItem) => void;
}

const CAT_ICON: Record<NotificationItem['category'], React.ComponentType<{ className?: string }>> = {
  official: Megaphone,
  works: HardHat,
  payment: Wallet,
  social: Bell,
  message: MessageCircle,
  system: Bell,
};

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  currentUserId,
  notifications,
  onMarkAllRead,
  onOpenNotification,
}) => {
  const { t } = useI18n();
  const unreadCount = notifications.filter((n) => !n.readBy.includes(currentUserId)).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E2DC] bg-white p-5">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#2C2420]">
            {t.notificationsTitle}
          </h1>
          <p className="mt-1 text-sm text-[#5C514B]">
            {unreadCount > 0
              ? `${unreadCount} notification${unreadCount > 1 ? 's' : ''} non lue${unreadCount > 1 ? 's' : ''}.`
              : 'Vous êtes à jour.'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#EAE1D5] bg-[#FBF7F2] px-3.5 text-xs font-medium text-[#2C2420] hover:bg-[#F2E8DC]"
          >
            <CheckCheck className="h-4 w-4 text-[#A63D32]" />
            Tout marquer comme lu
          </button>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white">
        {notifications.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#847871]">
            Aucune notification pour le moment.
          </div>
        ) : (
          <div className="divide-y divide-[#EFECE6]">
            {notifications.map((notif) => {
              const Icon = CAT_ICON[notif.category];
              const unread = !notif.readBy.includes(currentUserId);
              return (
                <button
                  key={notif.id}
                  type="button"
                  onClick={() => onOpenNotification(notif)}
                  className={`flex w-full items-start gap-3.5 p-4 text-left transition-colors hover:bg-[#FBF7F2] sm:px-5 ${
                    unread ? 'bg-[#FBF7F2]/70' : 'bg-white'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                      unread ? 'bg-[#F7EBE9] text-[#A63D32]' : 'bg-[#F3F2EF] text-[#5C514B]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className={`text-sm ${unread ? 'font-semibold text-[#2C2420]' : 'font-medium text-[#5C514B]'}`}>
                        {notif.title}
                      </span>
                      <span className="shrink-0 text-xs text-[#847871]">
                        {formatRelativeTime(notif.createdAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#5C514B]">{notif.body}</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
