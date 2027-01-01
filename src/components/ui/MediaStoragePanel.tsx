import React, { useCallback, useEffect, useState } from 'react';
import { Clock, HardDrive, Image as ImageIcon, Mic, RefreshCw, Trash2, Video } from 'lucide-react';
import {
  daysLeftFromTimestamp,
  formatBytes,
  getMediaStorageStats,
  listStoredMediaMetadata,
  MediaStorageStats,
  purgeExpiredMedia,
  StoredMediaRecord,
} from '../../data/mediaStorage';
import { useI18n } from '../../i18n/I18nContext';

interface MediaStoragePanelProps {
  compact?: boolean;
  onPurged?: (deletedCount: number, freedBytes: number) => void;
}

export const MediaStoragePanel: React.FC<MediaStoragePanelProps> = ({
  compact = false,
  onPurged,
}) => {
  const { t, lang } = useI18n();
  const [stats, setStats] = useState<MediaStorageStats | null>(null);
  const [items, setItems] = useState<Array<Omit<StoredMediaRecord, 'blob'>>>([]);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const [nextStats, nextItems] = await Promise.all([
      getMediaStorageStats(),
      compact ? Promise.resolve([]) : listStoredMediaMetadata(),
    ]);
    setStats(nextStats);
    setItems(nextItems);
  }, [compact]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleClean = async () => {
    setBusy(true);
    const res = await purgeExpiredMedia();
    await refresh();
    setBusy(false);
    onPurged?.(res.deletedCount, res.freedBytes);
  };

  if (!stats) {
    return null;
  }

  if (compact) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EAE1D5] bg-[#FBF7F2] px-3.5 py-2 text-xs text-[#5C514B]">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 tabular-nums">
          <HardDrive className="h-3.5 w-3.5 text-[#A63D32]" />
          <span className="font-medium text-[#2C2420]">
            {formatBytes(stats.totalBytes)}
          </span>
          <span>·</span>
          <span>
            {stats.totalFiles} {t.filesStored}
          </span>
          <span>·</span>
          <span>{lang === 'ar' ? 'حفظ 10 أيام' : 'Rétention 10 j'}</span>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={handleClean}
          className="inline-flex items-center gap-1 font-medium text-[#A63D32] hover:underline disabled:opacity-50"
        >
          <Trash2 className="h-3 w-3" />
          {t.cleanExpired}
        </button>
      </div>
    );
  }

  const usedPercent =
    stats.quotaBytes && stats.quotaBytes > 0
      ? Math.min(100, Math.max(stats.totalBytes > 0 ? 1 : 0, Math.round((stats.totalBytes / stats.quotaBytes) * 100)))
      : 0;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#2C2420]">
              {t.mediaStorageTitle}
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#5C514B]">
              {t.mediaRetentionDesc}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={refresh}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#DCD7CE] px-3 text-xs font-medium text-[#5C514B] hover:bg-[#F3F2EF]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {lang === 'ar' ? 'تحديث' : 'Actualiser'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleClean}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#A63D32] px-3.5 text-xs font-semibold text-white hover:bg-[#8C3127] disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t.cleanExpired}
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-[#EFECE6] bg-[#FDFCFA] p-3.5">
            <div className="text-xs text-[#847871]">
              {lang === 'ar' ? 'المساحة المستخدمة' : 'Espace utilisé'}
            </div>
            <div className="mt-1 font-display text-xl font-semibold text-[#2C2420] tabular-nums">
              {formatBytes(stats.totalBytes)}
            </div>
            {stats.quotaBytes && (
              <div className="mt-0.5 text-[11px] text-[#847871] tabular-nums">
                / {formatBytes(stats.quotaBytes)}
              </div>
            )}
          </div>
          <div className="rounded-xl border border-[#EFECE6] bg-[#FDFCFA] p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-[#847871]">
              <ImageIcon className="h-3.5 w-3.5 text-[#1F6E4A]" />
              {t.photo}s
            </div>
            <div className="mt-1 font-display text-xl font-semibold text-[#2C2420] tabular-nums">
              {stats.imagesCount}
            </div>
          </div>
          <div className="rounded-xl border border-[#EFECE6] bg-[#FDFCFA] p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-[#847871]">
              <Video className="h-3.5 w-3.5 text-[#A63D32]" />
              {t.video}s
            </div>
            <div className="mt-1 font-display text-xl font-semibold text-[#2C2420] tabular-nums">
              {stats.videosCount}
            </div>
          </div>
          <div className="rounded-xl border border-[#EFECE6] bg-[#FDFCFA] p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-[#847871]">
              <Mic className="h-3.5 w-3.5 text-[#A15C13]" />
              {lang === 'ar' ? 'رسائل صوتية' : 'Vocaux'}
            </div>
            <div className="mt-1 font-display text-xl font-semibold text-[#2C2420] tabular-nums">
              {stats.audioCount}
            </div>
          </div>
        </div>

        {stats.quotaBytes && (
          <div className="mt-4">
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFECE6]">
              <div className="h-full rounded-full bg-[#A63D32]" style={{ width: `${usedPercent}%` }} />
            </div>
            <div className="mt-1.5 flex flex-wrap justify-between gap-2 text-[11px] text-[#847871] tabular-nums">
              <span>
                {lang === 'ar'
                  ? `ملفات تنتهي خلال 48 ساعة: ${stats.expiringSoonCount}`
                  : `Fichiers expirant sous 48 h : ${stats.expiringSoonCount}`}
              </span>
              <span>
                {lang === 'ar'
                  ? `إجمالي الملفات المحذوفة: ${stats.lastPurgedFiles}`
                  : `Fichiers purgés cette session : ${stats.lastPurgedFiles}`}
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white">
        <div className="border-b border-[#EFECE6] px-5 py-3.5">
          <h3 className="font-display text-sm font-semibold text-[#2C2420]">
            {lang === 'ar'
              ? `الملفات المخزّنة حالياً (${items.length})`
              : `Fichiers actuellement stockés (${items.length})`}
          </h3>
        </div>
        {items.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#847871]">
            {lang === 'ar'
              ? 'لا توجد ملفات صور أو فيديو مرفوعة في IndexedDB بعد. سيتم حفظ أي ملف ترفعه لمدة 10 أيام تلقائياً.'
              : 'Aucun fichier photo, vidéo ou vocal importé dans IndexedDB pour le moment. Chaque fichier ajouté sera conservé 10 jours.'}
          </div>
        ) : (
          <div className="divide-y divide-[#EFECE6]">
            {items.map((item) => {
              const daysLeft = daysLeftFromTimestamp(item.expiresAt);
              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F3F2EF] text-[#5C514B]">
                      {item.kind === 'image' ? (
                        <ImageIcon className="h-4 w-4 text-[#1F6E4A]" />
                      ) : item.kind === 'video' ? (
                        <Video className="h-4 w-4 text-[#A63D32]" />
                      ) : (
                        <Mic className="h-4 w-4 text-[#A15C13]" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate font-medium text-[#2C2420]">{item.fileName}</div>
                      <div className="text-[11px] text-[#847871]">
                        {item.source === 'feed'
                          ? t.navFeed
                          : item.source === 'work'
                            ? t.navWorks
                            : t.navMessages}{' '}
                        · {formatBytes(item.size)}
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 font-medium text-[#A15C13] tabular-nums">
                    <Clock className="h-3.5 w-3.5" />
                    {lang === 'ar' ? `يُحذف خلال ${daysLeft} ي` : `Expire dans ${daysLeft} j`}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
