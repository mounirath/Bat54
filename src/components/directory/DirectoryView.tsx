import React, { useMemo, useState } from 'react';
import { MessageCircle, Phone, Search, Video } from 'lucide-react';
import { UserAccount } from '../../types';
import { Avatar } from '../ui/Common';
import { useI18n } from '../../i18n/I18nContext';

interface DirectoryViewProps {
  currentUser: UserAccount;
  users: UserAccount[];
  onOpenDirectChat: (userId: string) => void;
  onStartDirectCall: (userId: string, mode: 'audio' | 'video') => void;
}

export const DirectoryView: React.FC<DirectoryViewProps> = ({
  currentUser,
  users,
  onOpenDirectChat,
  onStartDirectCall,
}) => {
  const { t } = useI18n();
  const [search, setSearch] = useState('');
  const [floorFilter, setFloorFilter] = useState<number | 'all' | 'admin'>('all');
  const [onlyOnline, setOnlyOnline] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users
      .filter((u) => {
        if (floorFilter === 'all') return true;
        if (floorFilter === 'admin') return u.role === 'admin';
        return u.role === 'tenant' && u.floor === floorFilter;
      })
      .filter((u) => (onlyOnline ? u.isOnline : true))
      .filter((u) =>
        q
          ? `${u.fullName} ${u.apartment} ${u.id} ${u.phone}`.toLowerCase().includes(q)
          : true
      )
      .sort((a, b) => {
        if (a.role !== b.role) return a.role === 'admin' ? -1 : 1;
        return a.floor - b.floor || a.id.localeCompare(b.id);
      });
  }, [users, search, floorFilter, onlyOnline]);

  const onlineTotal = users.filter((u) => u.role === 'tenant' && u.isOnline).length;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-[#2C2420]">
              {t.directoryTitle}
            </h1>
            <p className="mt-1 text-sm text-[#5C514B] tabular-nums">
              40 appartements (4 par étage : RDC à 9e) + syndic · {onlineTotal} voisins actuellement en ligne.
            </p>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#5C514B]">
            <input
              type="checkbox"
              checked={onlyOnline}
              onChange={(e) => setOnlyOnline(e.target.checked)}
              className="h-4 w-4 rounded accent-[#A63D32]"
            />
            En ligne uniquement
          </label>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#847871]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par nom, appartement (ex : Appt 12)…"
              className="h-10 w-full rounded-lg border border-[#DCD7CE] bg-[#FDFCFA] pl-10 pr-3.5 text-sm text-[#2C2420] focus:border-[#A63D32] focus:bg-white focus:outline-none"
            />
          </div>
          <div className="slim-scroll flex items-center gap-1 overflow-x-auto">
            {(['all', 'admin', 0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as Array<'all' | 'admin' | number>).map((fl) => (
              <button
                key={String(fl)}
                type="button"
                onClick={() => setFloorFilter(fl)}
                className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  floorFilter === fl
                    ? 'bg-[#2C2420] text-white'
                    : 'bg-[#F3F2EF] text-[#5C514B] hover:text-[#2C2420]'
                }`}
              >
                {fl === 'all'
                  ? 'Tous'
                  : fl === 'admin'
                    ? 'Syndic'
                    : fl === 0
                      ? 'RDC'
                      : fl === 1
                        ? '1er'
                        : `${fl}e`}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((neighbor) => {
          const isMe = neighbor.id === currentUser.id;
          return (
            <div
              key={neighbor.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E5E2DC] bg-white p-4"
            >
              <div className="flex items-start gap-3">
                <Avatar user={neighbor} size="md" showPresence />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-display text-[15px] font-semibold text-[#2C2420]">
                    {neighbor.fullName}
                  </div>
                  <div className="text-xs text-[#847871]">
                    {neighbor.apartment}
                    {neighbor.role === 'tenant'
                      ? neighbor.floor === 0
                        ? ' · RDC'
                        : neighbor.floor === 1
                          ? ' · 1er étage'
                          : ` · ${neighbor.floor}e étage`
                      : ''}
                  </div>
                  <div className="mt-1 text-xs text-[#5C514B] tabular-nums">
                    {neighbor.phone}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#EFECE6] pt-3">
                <span className="text-[11px] text-[#847871]">
                  {neighbor.isOnline ? 'En ligne' : 'Hors ligne'}
                </span>
                {isMe ? (
                  <span className="text-xs font-medium text-[#A63D32]">Votre compte</span>
                ) : (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onOpenDirectChat(neighbor.id)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#F7EBE9] px-2.5 text-xs font-medium text-[#A63D32] hover:bg-[#EED9D6]"
                      title="Ouvrir une bulle de discussion"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Écrire
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartDirectCall(neighbor.id, 'audio')}
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F3F2EF] text-[#5C514B] hover:text-[#2C2420]"
                      title="Appel vocal"
                      aria-label={`Appel vocal avec ${neighbor.fullName}`}
                    >
                      <Phone className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartDirectCall(neighbor.id, 'video')}
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F3F2EF] text-[#5C514B] hover:text-[#2C2420]"
                      title="Appel vidéo"
                      aria-label={`Appel vidéo avec ${neighbor.fullName}`}
                    >
                      <Video className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-10 text-center text-sm text-[#847871]">
          Aucun voisin ne correspond à cette recherche.
        </div>
      )}
    </div>
  );
};
