import React, { useMemo } from 'react';
import { AlertCircle, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import { FeeCampaign, PaymentStatus, TenantPayment, UserAccount } from '../../types';
import { useI18n } from '../../i18n/I18nContext';
import { formatCurrency, formatDateFr } from '../../utils/format';

interface DuesViewProps {
  currentUser: UserAccount;
  campaigns: FeeCampaign[];
  payments: TenantPayment[];
  onGoToAdminFinance?: () => void;
}

const FEE_TYPE_LABELS = {
  monthly: 'Mensuelle',
  annual: 'Annuelle',
  exceptional: 'Exceptionnelle',
};

const STATUS_META: Record<PaymentStatus, { label: string; className: string; icon: React.ComponentType<{ className?: string }> }> = {
  paid: { label: 'Payé', className: 'text-[#1F6E4A] bg-[#EAF4EF]', icon: CheckCircle2 },
  pending: { label: 'En attente', className: 'text-[#A15C13] bg-[#FAF1E6]', icon: Clock },
  overdue: { label: 'En retard', className: 'text-[#A63D32] bg-[#F7EBE9]', icon: AlertCircle },
};

export const DuesView: React.FC<DuesViewProps> = ({
  currentUser,
  campaigns,
  payments,
  onGoToAdminFinance,
}) => {
  const { t } = useI18n();
  const isAdmin = currentUser.role === 'admin';

  const summary = useMemo(() => {
    const scope = isAdmin
      ? payments
      : payments.filter((p) => p.tenantId === currentUser.id);
    const paid = scope.filter((p) => p.status === 'paid').reduce((s, p) => s + p.amount, 0);
    const pending = scope.filter((p) => p.status === 'pending').reduce((s, p) => s + p.amount, 0);
    const overdue = scope.filter((p) => p.status === 'overdue').reduce((s, p) => s + p.amount, 0);
    const total = paid + pending + overdue;
    return { paid, pending, overdue, total, rate: total > 0 ? Math.round((paid / total) * 100) : 100 };
  }, [isAdmin, payments, currentUser.id]);

  const tenantRows = useMemo(() => {
    if (isAdmin) return [];
    const byCampaign = new Map(campaigns.map((c) => [c.id, c]));
    return payments
      .filter((p) => p.tenantId === currentUser.id)
      .map((p) => ({ payment: p, campaign: byCampaign.get(p.campaignId) }))
      .filter((row): row is { payment: TenantPayment; campaign: FeeCampaign } => Boolean(row.campaign))
      .sort((a, b) => b.campaign.createdAt - a.campaign.createdAt);
  }, [isAdmin, payments, campaigns, currentUser.id]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-[#E5E2DC] bg-white p-5">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#2C2420]">
            {isAdmin ? t.duesAdminTitle : t.duesTitle}
          </h1>
          <p className="mt-1 text-sm text-[#5C514B]">
            {isAdmin
              ? 'Aperçu global des 40 appartements. Ouvrez le tableau de bord syndic pour valider les règlements.'
              : `Suivi personnel des charges mensuelles, annuelles et exceptionnelles pour ${currentUser.apartment}.`}
          </p>
        </div>
        {isAdmin && onGoToAdminFinance && (
          <button
            type="button"
            onClick={onGoToAdminFinance}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-[#A63D32] px-4 text-xs font-semibold text-white hover:bg-[#8C3127]"
          >
            <ShieldCheck className="h-4 w-4" />
            Tableau financier syndic
          </button>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-4">
          <div className="text-xs text-[#847871]">
            {isAdmin ? 'Total encaissé' : 'Total réglé'}
          </div>
          <div className="mt-1 font-display text-2xl font-semibold text-[#1F6E4A] tabular-nums">
            {formatCurrency(summary.paid)}
          </div>
        </div>
        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-4">
          <div className="text-xs text-[#847871]">
            {isAdmin ? 'En attente' : 'À régler prochainement'}
          </div>
          <div className="mt-1 font-display text-2xl font-semibold text-[#A15C13] tabular-nums">
            {formatCurrency(summary.pending)}
          </div>
        </div>
        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-4">
          <div className="text-xs text-[#847871]">
            {isAdmin ? 'En retard' : 'Échéances en retard'}
          </div>
          <div className="mt-1 font-display text-2xl font-semibold text-[#A63D32] tabular-nums">
            {formatCurrency(summary.overdue)}
          </div>
        </div>
      </div>

      {/* Campaigns list for admin OR individual ledger for tenant */}
      <div className="overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white">
        <div className="border-b border-[#EFECE6] px-5 py-3.5">
          <h2 className="font-display text-base font-semibold text-[#2C2420]">
            {isAdmin ? 'Appels de fonds en cours' : 'Historique des appels de cotisation'}
          </h2>
        </div>

        {isAdmin ? (
          <div className="divide-y divide-[#EFECE6]">
            {campaigns.map((camp) => {
              const campPayments = payments.filter((p) => p.campaignId === camp.id);
              const paidCount = campPayments.filter((p) => p.status === 'paid').length;
              const collected = paidCount * camp.amount;
              const expected = campPayments.length * camp.amount;
              const pct = campPayments.length ? Math.round((paidCount / campPayments.length) * 100) : 0;
              return (
                <div key={camp.id} className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="text-xs text-[#847871]">
                        {FEE_TYPE_LABELS[camp.type]} · {camp.periodLabel} · Échéance {formatDateFr(camp.dueDate)}
                      </div>
                      <h3 className="mt-0.5 font-display text-base font-semibold text-[#2C2420]">
                        {camp.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#5C514B]">{camp.description}</p>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="font-display text-lg font-semibold text-[#2C2420]">
                        {formatCurrency(camp.amount)} <span className="text-xs font-normal text-[#847871]">/ appt</span>
                      </div>
                      <div className="text-xs text-[#5C514B]">
                        {paidCount}/{campPayments.length} payés ({pct} %)
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#EFECE6]">
                    <div className="h-full rounded-full bg-[#1F6E4A]" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="mt-1.5 flex justify-between text-[11px] text-[#847871] tabular-nums">
                    <span>Encaissé : {formatCurrency(collected)}</span>
                    <span>Objectif : {formatCurrency(expected)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="divide-y divide-[#EFECE6]">
            {tenantRows.map(({ payment, campaign }) => {
              const meta = STATUS_META[payment.status];
              const Icon = meta.icon;
              return (
                <div
                  key={payment.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs text-[#847871]">
                      {FEE_TYPE_LABELS[campaign.type]} · {campaign.periodLabel} · Échéance {formatDateFr(campaign.dueDate)}
                    </div>
                    <div className="mt-0.5 font-display text-[15px] font-semibold text-[#2C2420]">
                      {campaign.title}
                    </div>
                    <p className="mt-0.5 text-xs text-[#5C514B]">
                      {payment.paidAt
                        ? `Réglé le ${formatDateFr(payment.paidAt)}`
                        : campaign.description}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 tabular-nums">
                    <span className="font-display text-base font-semibold text-[#2C2420]">
                      {formatCurrency(payment.amount)}
                    </span>
                    <span className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${meta.className}`}>
                      <Icon className="h-3.5 w-3.5" />
                      {meta.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {!isAdmin && (
        <div className="rounded-2xl border border-[#EAE1D5] bg-[#FBF7F2] p-4 text-xs leading-relaxed text-[#5C514B]">
          Les règlements sont validés manuellement par le syndic dès réception de votre virement ou chèque. En cas de question sur un montant, ouvrez une conversation directe avec <strong className="text-[#2C2420]">Syndic Bâtiment 54</strong>.
        </div>
      )}
    </div>
  );
};
