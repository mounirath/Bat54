import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Wrench } from 'lucide-react';
import { BuildingWork, WorkStatus } from '../../types';
import { MediaFrame } from '../ui/Common';
import { InlineTranslator } from '../ui/InlineTranslator';
import { useI18n } from '../../i18n/I18nContext';
import { formatCurrency, formatDateFr } from '../../utils/format';

interface WorksViewProps {
  works: BuildingWork[];
  isAdmin: boolean;
  onUpdateStatus?: (workId: string, status: WorkStatus, progress: number) => void;
  onGoToAdminWorks?: () => void;
}

const STATUS_META: Record<WorkStatus, { label: string; colorClass: string; icon: React.ComponentType<{ className?: string }> }> = {
  planned: { label: 'Planifié', colorClass: 'text-[#A15C13] bg-[#FAF1E6]', icon: Calendar },
  in_progress: { label: 'En cours', colorClass: 'text-[#A63D32] bg-[#F7EBE9]', icon: Wrench },
  completed: { label: 'Terminé', colorClass: 'text-[#1F6E4A] bg-[#EAF4EF]', icon: CheckCircle2 },
};

export const WorksView: React.FC<WorksViewProps> = ({
  works,
  isAdmin,
  onUpdateStatus,
  onGoToAdminWorks,
}) => {
  const { t, autoTranslate } = useI18n();
  const [filter, setFilter] = useState<'all' | WorkStatus>('all');

  const filtered = useMemo(() => {
    const base = filter === 'all' ? works : works.filter((w) => w.status === filter);
    return [...base].sort((a, b) => b.updatedAt - a.updatedAt);
  }, [works, filter]);

  const counts = useMemo(
    () => ({
      all: works.length,
      in_progress: works.filter((w) => w.status === 'in_progress').length,
      planned: works.filter((w) => w.status === 'planned').length,
      completed: works.filter((w) => w.status === 'completed').length,
    }),
    [works]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-[#E5E2DC] bg-white p-5">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#2C2420]">
            {t.worksTitle}
          </h1>
          <p className="mt-1 text-sm text-[#5C514B]">
            {t.worksSubtitle}
          </p>
        </div>
        {isAdmin && onGoToAdminWorks && (
          <button
            type="button"
            onClick={onGoToAdminWorks}
            className="h-10 shrink-0 rounded-lg bg-[#A63D32] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#8C3127]"
          >
            Gérer / Publier des travaux
          </button>
        )}
      </div>

      <div className="slim-scroll flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'all', label: `Tous (${counts.all})` },
            { id: 'in_progress', label: `En cours (${counts.in_progress})` },
            { id: 'planned', label: `Planifiés (${counts.planned})` },
            { id: 'completed', label: `Terminés (${counts.completed})` },
          ] as Array<{ id: 'all' | WorkStatus; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-medium tabular-nums transition-colors ${
              filter === tab.id
                ? 'bg-[#2C2420] text-[#FBF7F2]'
                : 'border border-[#E5E2DC] bg-white text-[#5C514B] hover:bg-[#FBF7F2]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {filtered.map((work) => {
          const meta = STATUS_META[work.status];
          const StatusIcon = meta.icon;
          return (
            <article
              key={work.id}
              className="overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white"
            >
              {work.media.length > 0 && (
                <MediaFrame
                  src={work.media[0].url}
                  alt={work.title}
                  type={work.media[0].type}
                  className="h-56 w-full object-cover sm:h-64"
                />
              )}
              <div className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[#847871]">
                    {work.category} · {work.contractor}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium ${meta.colorClass}`}
                  >
                    <StatusIcon className="h-3.5 w-3.5" />
                    {meta.label}
                  </span>
                </div>

                <h2 className="mt-2 font-display text-xl font-semibold text-[#2C2420]">
                  {work.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#5C514B]">
                  {work.description}
                </p>
                <InlineTranslator
                  text={`${work.title}\n\n${work.description}`}
                  autoTrigger={autoTranslate}
                />

                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs text-[#5C514B] tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-[#847871]" />
                      Du {formatDateFr(work.startDate)} au {formatDateFr(work.endDate)}
                    </span>
                    <span className="font-semibold text-[#2C2420]">{work.progress} %</span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#EFECE6]">
                    <div
                      className={`h-full rounded-full transition-all ${
                        work.status === 'completed' ? 'bg-[#1F6E4A]' : 'bg-[#A63D32]'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(0, work.progress))}%` }}
                    />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFECE6] pt-3.5 text-xs text-[#5C514B]">
                  <span className="tabular-nums">
                    Budget estimé : <strong className="text-[#2C2420]">{formatCurrency(work.budget)}</strong>
                  </span>

                  {isAdmin && onUpdateStatus && (
                    <div className="flex items-center gap-1.5">
                      {(['planned', 'in_progress', 'completed'] as WorkStatus[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            onUpdateStatus(
                              work.id,
                              st,
                              st === 'completed' ? 100 : st === 'in_progress' ? Math.max(work.progress, 50) : 10
                            )
                          }
                          className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                            work.status === st
                              ? 'bg-[#2C2420] text-white'
                              : 'bg-[#F3F2EF] text-[#5C514B] hover:text-[#2C2420]'
                          }`}
                        >
                          {STATUS_META[st].label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
