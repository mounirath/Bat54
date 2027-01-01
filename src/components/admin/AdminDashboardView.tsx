import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  HardDrive,
  HardHat,
  Image as ImageIcon,
  KeyRound,
  Megaphone,
  Pencil,
  Plus,
  Search,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  BuildingWork,
  FeeCampaign,
  FeeType,
  PaymentStatus,
  PostMedia,
  TenantPayment,
  UserAccount,
  WorkStatus,
} from '../../types';
import { Avatar } from '../ui/Common';
import { MediaStoragePanel } from '../ui/MediaStoragePanel';
import { saveMediaFile } from '../../data/mediaStorage';
import { useI18n } from '../../i18n/I18nContext';
import { formatCurrency, formatDateFr, uid } from '../../utils/format';

type AdminTab = 'finance' | 'works' | 'tenants' | 'storage';

interface AdminDashboardViewProps {
  initialTab?: AdminTab;
  users: UserAccount[];
  works: BuildingWork[];
  campaigns: FeeCampaign[];
  payments: TenantPayment[];
  onCreateCampaign: (campaign: Omit<FeeCampaign, 'id' | 'createdAt'>) => void;
  onUpdatePayment: (paymentId: string, status: PaymentStatus, paidAt?: string) => void;
  onCreateWork: (work: Omit<BuildingWork, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateWorkStatus: (workId: string, status: WorkStatus, progress: number) => void;
  onPublishOfficialNotice: (title: string, content: string, pinned: boolean) => void;
  onUpdateTenant: (userId: string, patch: Partial<Pick<UserAccount, 'fullName' | 'phone' | 'email' | 'floor'>>) => void;
  onResetPassword: (userId: string, newPassword: string) => void;
}

const PAYMENT_LABELS: Record<PaymentStatus, { label: string; className: string }> = {
  paid: { label: 'Payé', className: 'text-[#1F6E4A] bg-[#EAF4EF]' },
  pending: { label: 'En attente', className: 'text-[#A15C13] bg-[#FAF1E6]' },
  overdue: { label: 'En retard', className: 'text-[#A63D32] bg-[#F7EBE9]' },
};

const FEE_LABELS: Record<FeeType, string> = {
  monthly: 'Mensuelle',
  annual: 'Annuelle',
  exceptional: 'Exceptionnelle (travaux)',
};

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  initialTab = 'finance',
  users,
  works,
  campaigns,
  payments,
  onCreateCampaign,
  onUpdatePayment,
  onCreateWork,
  onUpdateWorkStatus,
  onPublishOfficialNotice,
  onUpdateTenant,
  onResetPassword,
}) => {
  const { t } = useI18n();
  const [tab, setTab] = useState<AdminTab>(initialTab);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>(campaigns[1]?.id ?? campaigns[0]?.id ?? '');
  const [tenantSearch, setTenantSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [feedback, setFeedback] = useState('');

  // New Campaign Modal
  const [showCampaignModal, setShowCampaignModal] = useState(false);
  const [campTitle, setCampTitle] = useState('');
  const [campType, setCampType] = useState<FeeType>('monthly');
  const [campAmount, setCampAmount] = useState('65');
  const [campPeriod, setCampPeriod] = useState('Février 2027');
  const [campDueDate, setCampDueDate] = useState('2027-02-10');
  const [campDesc, setCampDesc] = useState('');

  // Works form
  const [workTitle, setWorkTitle] = useState('');
  const [workCategory, setWorkCategory] = useState('Parties communes');
  const [workContractor, setWorkContractor] = useState('');
  const [workBudget, setWorkBudget] = useState('');
  const [workStart, setWorkStart] = useState('2027-02-01');
  const [workEnd, setWorkEnd] = useState('2027-02-15');
  const [workStatus, setWorkStatus] = useState<WorkStatus>('planned');
  const [workDesc, setWorkDesc] = useState('');
  const [workMedia, setWorkMedia] = useState<PostMedia[]>([]);
  const workFileRef = useRef<HTMLInputElement>(null);

  // Official Notice form
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeContent, setNoticeContent] = useState('');
  const [noticePinned, setNoticePinned] = useState(true);

  // Tenant Edit Modal
  const [editingTenant, setEditingTenant] = useState<UserAccount | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editNewPassword, setEditNewPassword] = useState('');

  const tenants = useMemo(
    () => users.filter((u) => u.role === 'tenant').sort((a, b) => a.id.localeCompare(b.id)),
    [users]
  );

  const globalFinance = useMemo(() => {
    const collected = payments.filter((p) => p.status === 'paid').reduce((s, p) => s + p.amount, 0);
    const pending = payments.filter((p) => p.status === 'pending').reduce((s, p) => s + p.amount, 0);
    const overdue = payments.filter((p) => p.status === 'overdue').reduce((s, p) => s + p.amount, 0);
    const total = collected + pending + overdue;
    return {
      collected,
      pending,
      overdue,
      total,
      rate: total > 0 ? Math.round((collected / total) * 100) : 0,
    };
  }, [payments]);

  const activeCampaign = campaigns.find((c) => c.id === selectedCampaignId) ?? campaigns[0];
  const latestMonthlyCampaign = campaigns.find((c) => c.type === 'monthly');
  const latestAnnualCampaign = campaigns.find((c) => c.type === 'annual');

  const ledgerRows = useMemo(() => {
    const q = tenantSearch.trim().toLowerCase();
    return tenants
      .map((tenant) => {
        const pay = activeCampaign
          ? payments.find((p) => p.campaignId === activeCampaign.id && p.tenantId === tenant.id)
          : undefined;
        const monthlyPay = latestMonthlyCampaign
          ? payments.find((p) => p.campaignId === latestMonthlyCampaign.id && p.tenantId === tenant.id)
          : undefined;
        const annualPay = latestAnnualCampaign
          ? payments.find((p) => p.campaignId === latestAnnualCampaign.id && p.tenantId === tenant.id)
          : undefined;
        return { tenant, pay, monthlyPay, annualPay };
      })
      .filter((row) =>
        statusFilter === 'all' ? true : row.pay?.status === statusFilter
      )
      .filter((row) =>
        q
          ? `${row.tenant.fullName} ${row.tenant.apartment} ${row.tenant.id}`.toLowerCase().includes(q)
          : true
      );
  }, [tenants, payments, activeCampaign, latestMonthlyCampaign, latestAnnualCampaign, statusFilter, tenantSearch]);

  const flash = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(''), 3500);
  };

  const handleCreateCampaignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(campAmount);
    if (!campTitle.trim() || Number.isNaN(amount) || amount <= 0) return;
    onCreateCampaign({
      title: campTitle.trim(),
      description: campDesc.trim() || 'Appel de fonds adressé aux 40 appartements.',
      type: campType,
      amount,
      periodLabel: campPeriod.trim() || '2027',
      dueDate: campDueDate,
    });
    setShowCampaignModal(false);
    setCampTitle('');
    setCampDesc('');
    flash('Nouvelle cotisation appliquée aux 40 appartements et notifiée aux locataires.');
  };

  const handleWorkFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const kind = file.type.startsWith('video/') ? 'video' : 'image';
      const saved = await saveMediaFile(file, {
        kind,
        source: 'work',
        fileName: file.name,
      });
      setWorkMedia([{ id: uid('wm'), type: kind, url: saved.url, caption: file.name }]);
    } catch {
      flash('Impossible de stocker le média (IndexedDB).');
    }
    e.target.value = '';
  };

  const handleCreateWorkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!workTitle.trim() || !workDesc.trim()) return;
    onCreateWork({
      title: workTitle.trim(),
      description: workDesc.trim(),
      category: workCategory.trim() || 'Entretien',
      contractor: workContractor.trim() || 'Entreprise mandatée',
      budget: Number(workBudget) || 0,
      startDate: workStart,
      endDate: workEnd,
      status: workStatus,
      progress: workStatus === 'completed' ? 100 : workStatus === 'in_progress' ? 40 : 0,
      media: workMedia,
    });
    setWorkTitle('');
    setWorkDesc('');
    setWorkContractor('');
    setWorkBudget('');
    setWorkMedia([]);
    flash('Chantier publié dans Travaux et dans le fil d’actualité.');
  };

  const handlePublishNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeContent.trim()) return;
    onPublishOfficialNotice(noticeTitle.trim(), noticeContent.trim(), noticePinned);
    setNoticeTitle('');
    setNoticeContent('');
    flash('Annonce officielle publiée dans le fil d’actualité.');
  };

  const openEditTenant = (u: UserAccount) => {
    setEditingTenant(u);
    setEditName(u.fullName);
    setEditPhone(u.phone);
    setEditEmail(u.email);
    setEditNewPassword('');
  };

  const handleSaveTenant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTenant) return;
    onUpdateTenant(editingTenant.id, {
      fullName: editName.trim() || editingTenant.fullName,
      phone: editPhone.trim(),
      email: editEmail.trim(),
    });
    if (editNewPassword.trim()) {
      onResetPassword(editingTenant.id, editNewPassword.trim());
    }
    setEditingTenant(null);
    flash(`Fiche ${editingTenant.apartment} mise à jour.`);
  };

  const editingHistory = useMemo(() => {
    if (!editingTenant) return [];
    const byCamp = new Map(campaigns.map((c) => [c.id, c]));
    return payments
      .filter((p) => p.tenantId === editingTenant.id)
      .map((p) => ({ p, camp: byCamp.get(p.campaignId) }))
      .filter((x): x is { p: TenantPayment; camp: FeeCampaign } => Boolean(x.camp));
  }, [editingTenant, payments, campaigns]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-[#E5E2DC] bg-white p-5">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#2C2420]">
            Espace Syndic — Administration
          </h1>
          <p className="mt-1 text-sm text-[#5C514B]">
            Pilotage financier des 40 appartements, gestion des travaux et annuaire des comptes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCampaignModal(true)}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-[#A63D32] px-4 text-xs font-semibold text-white hover:bg-[#8C3127]"
        >
          <Plus className="h-4 w-4" />
          Lancer une nouvelle cotisation
        </button>
      </div>

      {feedback && (
        <div className="rounded-xl border border-[#C9E2D4] bg-[#EAF4EF] px-4 py-2.5 text-sm font-medium text-[#1F6E4A]">
          {feedback}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: 'finance', label: t.tabFinance, icon: Wallet },
            { id: 'works', label: t.tabWorks, icon: HardHat },
            { id: 'tenants', label: t.tabTenants, icon: Users },
            { id: 'storage', label: t.tabStorage, icon: HardDrive },
          ] as Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }>
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-xs font-medium transition-colors ${
                active
                  ? 'bg-[#2C2420] text-[#FBF7F2]'
                  : 'border border-[#E5E2DC] bg-white text-[#5C514B] hover:bg-[#FBF7F2]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: FINANCE */}
      {tab === 'finance' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-4">
              <div className="text-xs text-[#847871]">Total encaissé</div>
              <div className="mt-1 font-display text-2xl font-semibold text-[#1F6E4A] tabular-nums">
                {formatCurrency(globalFinance.collected)}
              </div>
            </div>
            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-4">
              <div className="text-xs text-[#847871]">Total en attente</div>
              <div className="mt-1 font-display text-2xl font-semibold text-[#A15C13] tabular-nums">
                {formatCurrency(globalFinance.pending)}
              </div>
            </div>
            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-4">
              <div className="text-xs text-[#847871]">Total en retard</div>
              <div className="mt-1 font-display text-2xl font-semibold text-[#A63D32] tabular-nums">
                {formatCurrency(globalFinance.overdue)}
              </div>
            </div>
            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-4">
              <div className="text-xs text-[#847871]">Taux de recouvrement</div>
              <div className="mt-1 font-display text-2xl font-semibold text-[#2C2420] tabular-nums">
                {globalFinance.rate} %
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE6]">
                <div
                  className="h-full rounded-full bg-[#1F6E4A]"
                  style={{ width: `${globalFinance.rate}%` }}
                />
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white">
            <div className="flex flex-col gap-3 border-b border-[#EFECE6] p-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-xs font-medium text-[#5C514B]">Appel sélectionné :</label>
                <select
                  value={activeCampaign?.id ?? ''}
                  onChange={(e) => setSelectedCampaignId(e.target.value)}
                  className="h-9 rounded-lg border border-[#DCD7CE] bg-[#FDFCFA] px-3 text-xs font-medium text-[#2C2420] focus:border-[#A63D32] focus:outline-none"
                >
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({formatCurrency(c.amount)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#847871]" />
                  <input
                    type="search"
                    value={tenantSearch}
                    onChange={(e) => setTenantSearch(e.target.value)}
                    placeholder="Filtrer un appt…"
                    className="h-9 w-44 rounded-lg border border-[#DCD7CE] bg-[#FDFCFA] pl-8 pr-2.5 text-xs focus:border-[#A63D32] focus:outline-none"
                  />
                </div>
                {(['all', 'paid', 'pending', 'overdue'] as Array<'all' | PaymentStatus>).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                      statusFilter === st
                        ? 'bg-[#2C2420] text-white'
                        : 'bg-[#F3F2EF] text-[#5C514B] hover:text-[#2C2420]'
                    }`}
                  >
                    {st === 'all' ? 'Tous' : PAYMENT_LABELS[st].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[#EFECE6] bg-[#FBF7F2] text-[#5C514B]">
                    <th className="px-4 py-3 font-semibold">Appartement & locataire</th>
                    <th className="px-4 py-3 font-semibold">Statut mensuel</th>
                    <th className="px-4 py-3 font-semibold">Statut annuel</th>
                    <th className="px-4 py-3 font-semibold">Appel sélectionné</th>
                    <th className="px-4 py-3 text-right font-semibold">Montant</th>
                    <th className="px-4 py-3 text-right font-semibold">Validation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE6]">
                  {ledgerRows.map(({ tenant, pay, monthlyPay, annualPay }) => {
                    const pMeta = pay ? PAYMENT_LABELS[pay.status] : PAYMENT_LABELS.pending;
                    const mMeta = monthlyPay ? PAYMENT_LABELS[monthlyPay.status] : null;
                    const aMeta = annualPay ? PAYMENT_LABELS[annualPay.status] : null;

                    return (
                      <tr key={tenant.id} className="hover:bg-[#FBF7F2]/60">
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2.5">
                            <Avatar user={tenant} size="xs" />
                            <div>
                              <div className="font-medium text-[#2C2420]">{tenant.fullName}</div>
                              <div className="text-[11px] text-[#847871]">
                                {tenant.apartment} · {tenant.id}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          {mMeta && (
                            <span className={`inline-block rounded-md px-2 py-0.5 font-medium ${mMeta.className}`}>
                              {mMeta.label}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5">
                          {aMeta && (
                            <span className={`inline-block rounded-md px-2 py-0.5 font-medium ${aMeta.className}`}>
                              {aMeta.label}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5">
                          <span className={`inline-block rounded-md px-2 py-0.5 font-medium ${pMeta.className}`}>
                            {pMeta.label}
                          </span>
                          {pay?.paidAt && (
                            <span className="ml-2 text-[11px] text-[#847871] tabular-nums">
                              {formatDateFr(pay.paidAt)}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-[#2C2420] tabular-nums">
                          {formatCurrency(pay?.amount ?? activeCampaign?.amount ?? 0)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          {pay && pay.status !== 'paid' ? (
                            <button
                              type="button"
                              onClick={() => {
                                const today = new Date().toISOString().slice(0, 10);
                                onUpdatePayment(pay.id, 'paid', today);
                                flash(`Paiement validé pour ${tenant.apartment} (${formatDateFr(today)}).`);
                              }}
                              className="inline-flex h-7 items-center gap-1 rounded-md bg-[#1F6E4A] px-2.5 font-medium text-white hover:bg-[#18593C]"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Marquer payé
                            </button>
                          ) : pay ? (
                            <button
                              type="button"
                              onClick={() => onUpdatePayment(pay.id, 'pending', undefined)}
                              className="inline-flex h-7 items-center rounded-md border border-[#DCD7CE] px-2.5 text-[#5C514B] hover:bg-[#F3F2EF]"
                            >
                              Annuler
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: WORKS & OFFICIAL NOTICES */}
      {tab === 'works' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Publish Official Pinned Notice */}
          <form
            onSubmit={handlePublishNotice}
            className="space-y-3 rounded-2xl border border-[#EAE1D5] bg-[#FBF7F2] p-5"
          >
            <div className="flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-[#A63D32]" />
              <h2 className="font-display text-lg font-semibold text-[#2C2420]">
                Publier une information officielle
              </h2>
            </div>
            <p className="text-xs text-[#5C514B]">
              Diffusée directement dans le fil d’actualité de tous les résidents avec notification.
            </p>
            <input
              type="text"
              required
              value={noticeTitle}
              onChange={(e) => setNoticeTitle(e.target.value)}
              placeholder="Titre de l’annonce (ex : Coupure d’eau programmée)"
              className="h-10 w-full rounded-lg border border-[#DCD7CE] bg-white px-3.5 text-sm focus:border-[#A63D32] focus:outline-none"
            />
            <textarea
              rows={4}
              required
              value={noticeContent}
              onChange={(e) => setNoticeContent(e.target.value)}
              placeholder="Détails, horaires, recommandations aux locataires…"
              className="w-full resize-none rounded-lg border border-[#DCD7CE] bg-white p-3.5 text-sm focus:border-[#A63D32] focus:outline-none"
            />
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#2C2420]">
              <input
                type="checkbox"
                checked={noticePinned}
                onChange={(e) => setNoticePinned(e.target.checked)}
                className="h-4 w-4 rounded accent-[#A63D32]"
              />
              Épingler en haut du fil d’actualité
            </label>
            <button
              type="submit"
              className="h-10 w-full rounded-lg bg-[#A63D32] text-xs font-semibold text-white hover:bg-[#8C3127]"
            >
              Publier l’annonce officielle
            </button>

            <div className="border-t border-[#EAE1D5] pt-4">
              <h3 className="text-xs font-semibold text-[#2C2420]">
                Chantiers enregistrés ({works.length})
              </h3>
              <div className="mt-2 space-y-2">
                {works.map((w) => (
                  <div
                    key={w.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EAE1D5] bg-white px-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold text-[#2C2420]">{w.title}</div>
                      <div className="text-[11px] text-[#847871] tabular-nums">
                        {formatDateFr(w.startDate)} → {formatDateFr(w.endDate)}
                      </div>
                    </div>
                    <select
                      value={w.status}
                      onChange={(e) => {
                        const st = e.target.value as WorkStatus;
                        onUpdateWorkStatus(w.id, st, st === 'completed' ? 100 : st === 'in_progress' ? 50 : 10);
                      }}
                      className="h-8 rounded-md border border-[#DCD7CE] px-2 text-[11px] font-medium"
                    >
                      <option value="planned">Planifié</option>
                      <option value="in_progress">En cours</option>
                      <option value="completed">Terminé</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>
          </form>

          {/* Publish New Work */}
          <form
            onSubmit={handleCreateWorkSubmit}
            className="space-y-3 rounded-2xl border border-[#E5E2DC] bg-white p-5"
          >
            <div className="flex items-center gap-2">
              <HardHat className="h-5 w-5 text-[#A63D32]" />
              <h2 className="font-display text-lg font-semibold text-[#2C2420]">
                Publier des travaux
              </h2>
            </div>
            <input
              type="text"
              required
              value={workTitle}
              onChange={(e) => setWorkTitle(e.target.value)}
              placeholder="Intitulé des travaux"
              className="h-10 w-full rounded-lg border border-[#DCD7CE] px-3.5 text-sm focus:border-[#A63D32] focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={workCategory}
                onChange={(e) => setWorkCategory(e.target.value)}
                placeholder="Catégorie"
                className="h-10 rounded-lg border border-[#DCD7CE] px-3 text-xs focus:border-[#A63D32] focus:outline-none"
              />
              <input
                type="text"
                value={workContractor}
                onChange={(e) => setWorkContractor(e.target.value)}
                placeholder="Prestataire"
                className="h-10 rounded-lg border border-[#DCD7CE] px-3 text-xs focus:border-[#A63D32] focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-[11px] text-[#847871]">Date de début</label>
                <input
                  type="date"
                  value={workStart}
                  onChange={(e) => setWorkStart(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[#DCD7CE] px-2.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-[#847871]">Date de fin prévue</label>
                <input
                  type="date"
                  value={workEnd}
                  onChange={(e) => setWorkEnd(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[#DCD7CE] px-2.5 text-xs"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-[11px] text-[#847871]">Budget (DA)</label>
                <input
                  type="number"
                  min="0"
                  value={workBudget}
                  onChange={(e) => setWorkBudget(e.target.value)}
                  placeholder="ex : 4500"
                  className="h-9 w-full rounded-lg border border-[#DCD7CE] px-3 text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-[#847871]">Statut</label>
                <select
                  value={workStatus}
                  onChange={(e) => setWorkStatus(e.target.value as WorkStatus)}
                  className="h-9 w-full rounded-lg border border-[#DCD7CE] px-2.5 text-xs"
                >
                  <option value="planned">Planifié</option>
                  <option value="in_progress">En cours</option>
                  <option value="completed">Terminé</option>
                </select>
              </div>
            </div>
            <textarea
              rows={3}
              required
              value={workDesc}
              onChange={(e) => setWorkDesc(e.target.value)}
              placeholder="Description de l'intervention et impact éventuel sur les accès…"
              className="w-full resize-none rounded-lg border border-[#DCD7CE] p-3 text-sm focus:border-[#A63D32] focus:outline-none"
            />
            <div className="flex items-center justify-between gap-2">
              <input
                ref={workFileRef}
                type="file"
                accept="image/*,video/*"
                className="hidden"
                onChange={handleWorkFile}
              />
              <button
                type="button"
                onClick={() => workFileRef.current?.click()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#DCD7CE] px-3 text-xs font-medium text-[#5C514B] hover:bg-[#F3F2EF]"
              >
                <ImageIcon className="h-4 w-4 text-[#1F6E4A]" />
                {workMedia.length > 0 ? 'Média ajouté (changer)' : 'Ajouter photo / vidéo'}
              </button>
              <button
                type="submit"
                className="h-9 rounded-lg bg-[#2C2420] px-4 text-xs font-semibold text-white hover:bg-[#1E1815]"
              >
                Enregistrer & diffuser
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: TENANTS MANAGEMENT */}
      {tab === 'tenants' && (
        <div className="overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE6] p-4">
            <h2 className="font-display text-base font-semibold text-[#2C2420]">
              Annuaire & gestion des 40 comptes
            </h2>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#847871]" />
              <input
                type="search"
                value={tenantSearch}
                onChange={(e) => setTenantSearch(e.target.value)}
                placeholder="Chercher un locataire…"
                className="h-9 w-56 rounded-lg border border-[#DCD7CE] bg-[#FDFCFA] pl-8 pr-3 text-xs focus:border-[#A63D32] focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#EFECE6] bg-[#FBF7F2] text-[#5C514B]">
                  <th className="px-4 py-3 font-semibold">Identifiant</th>
                  <th className="px-4 py-3 font-semibold">Locataire</th>
                  <th className="px-4 py-3 font-semibold">Téléphone</th>
                  <th className="px-4 py-3 font-semibold">Étage</th>
                  <th className="px-4 py-3 font-semibold">Mot de passe</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE6]">
                {tenants
                  .filter((t) => {
                    const q = tenantSearch.trim().toLowerCase();
                    return q ? `${t.fullName} ${t.id} ${t.apartment} ${t.phone}`.toLowerCase().includes(q) : true;
                  })
                  .map((t) => (
                    <tr key={t.id} className="hover:bg-[#FBF7F2]/60">
                      <td className="px-4 py-2.5 font-mono font-medium text-[#2C2420]">{t.id}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <Avatar user={t} size="xs" />
                          <div>
                            <div className="font-medium text-[#2C2420]">{t.fullName}</div>
                            <div className="text-[11px] text-[#847871]">{t.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-[#5C514B] tabular-nums">{t.phone}</td>
                      <td className="px-4 py-2.5 text-[#5C514B]">
                        {t.floor === 0 ? 'RDC' : t.floor === 1 ? '1er étage' : `${t.floor}e étage`}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[#847871]">{t.password}</td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => openEditTenant(t)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#DCD7CE] px-2.5 font-medium text-[#2C2420] hover:bg-[#F3F2EF]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Modifier / Accès
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: MEDIA STORAGE (IndexedDB 10-day retention) */}
      {tab === 'storage' && (
        <MediaStoragePanel
          onPurged={(count) => {
            flash(
              count > 0
                ? `${count} fichier${count > 1 ? 's' : ''} expiré${count > 1 ? 's' : ''} supprimé${count > 1 ? 's' : ''} d’IndexedDB.`
                : 'Aucun fichier expiré à supprimer.'
            );
          }}
        />
      )}

      {/* Modal: New Fee Campaign */}
      {showCampaignModal && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/45 p-4"
          onClick={() => setShowCampaignModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#E5E2DC] bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EFECE6] px-5 py-4">
              <h2 className="font-display text-lg font-semibold text-[#2C2420]">
                Lancer une nouvelle cotisation
              </h2>
              <button
                type="button"
                onClick={() => setShowCampaignModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5C514B] hover:bg-[#F3F2EF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateCampaignSubmit} className="space-y-3.5 p-5">
              <p className="text-xs text-[#5C514B]">
                Cet appel de fonds sera appliqué automatiquement aux 40 appartements.
              </p>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#2C2420]">Type</label>
                <select
                  value={campType}
                  onChange={(e) => setCampType(e.target.value as FeeType)}
                  className="h-10 w-full rounded-lg border border-[#DCD7CE] px-3 text-sm"
                >
                  {(Object.keys(FEE_LABELS) as FeeType[]).map((ft) => (
                    <option key={ft} value={ft}>
                      {FEE_LABELS[ft]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#2C2420]">Intitulé</label>
                <input
                  type="text"
                  required
                  value={campTitle}
                  onChange={(e) => setCampTitle(e.target.value)}
                  placeholder="ex : Charges courantes — Février 2027"
                  className="h-10 w-full rounded-lg border border-[#DCD7CE] px-3 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#2C2420]">Montant (DA)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={campAmount}
                    onChange={(e) => setCampAmount(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#DCD7CE] px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#2C2420]">Échéance</label>
                  <input
                    type="date"
                    required
                    value={campDueDate}
                    onChange={(e) => setCampDueDate(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#DCD7CE] px-3 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#2C2420]">Période</label>
                <input
                  type="text"
                  value={campPeriod}
                  onChange={(e) => setCampPeriod(e.target.value)}
                  placeholder="ex : Février 2027"
                  className="h-10 w-full rounded-lg border border-[#DCD7CE] px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#2C2420]">Description</label>
                <textarea
                  rows={2}
                  value={campDesc}
                  onChange={(e) => setCampDesc(e.target.value)}
                  placeholder="Détail de la répartition des charges…"
                  className="w-full resize-none rounded-lg border border-[#DCD7CE] p-3 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowCampaignModal(false)}
                  className="h-10 rounded-lg px-4 text-xs font-medium text-[#5C514B] hover:bg-[#F3F2EF]"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="h-10 rounded-lg bg-[#A63D32] px-4 text-xs font-semibold text-white hover:bg-[#8C3127]"
                >
                  Créer et notifier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Tenant & Reset Password + Payment History */}
      {editingTenant && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/45 p-4"
          onClick={() => setEditingTenant(null)}
        >
          <div
            className="slim-scroll max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E5E2DC] bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EFECE6] px-5 py-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#2C2420]">
                  {editingTenant.apartment} — {editingTenant.id}
                </h2>
                <p className="text-xs text-[#847871]">Édition du profil, mot de passe et cotisations</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingTenant(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5C514B] hover:bg-[#F3F2EF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTenant} className="space-y-3.5 p-5">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#2C2420]">Nom complet</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#DCD7CE] px-3 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#2C2420]">Téléphone</label>
                  <input
                    type="text"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#DCD7CE] px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#2C2420]">E-mail</label>
                  <input
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#DCD7CE] px-3 text-sm"
                  />
                </div>
              </div>
              <div className="rounded-xl border border-[#EAE1D5] bg-[#FBF7F2] p-3.5">
                <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#2C2420]">
                  <KeyRound className="h-3.5 w-3.5 text-[#A63D32]" />
                  Réinitialiser le mot de passe
                </label>
                <input
                  type="text"
                  value={editNewPassword}
                  onChange={(e) => setEditNewPassword(e.target.value)}
                  placeholder={`Actuel : ${editingTenant.password} (laisser vide pour conserver)`}
                  className="h-9 w-full rounded-lg border border-[#DCD7CE] bg-white px-3 font-mono text-xs"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingTenant(null)}
                  className="h-9 rounded-lg px-4 text-xs font-medium text-[#5C514B] hover:bg-[#F3F2EF]"
                >
                  Fermer
                </button>
                <button
                  type="submit"
                  className="h-9 rounded-lg bg-[#A63D32] px-4 text-xs font-semibold text-white hover:bg-[#8C3127]"
                >
                  Enregistrer
                </button>
              </div>
            </form>

            <div className="border-t border-[#EFECE6] px-5 pb-5 pt-4">
              <h3 className="text-xs font-semibold text-[#2C2420]">
                Historique des cotisations
              </h3>
              <div className="mt-2 divide-y divide-[#EFECE6] rounded-xl border border-[#EFECE6]">
                {editingHistory.map(({ p, camp }) => {
                  const meta = PAYMENT_LABELS[p.status];
                  return (
                    <div key={p.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium text-[#2C2420]">{camp.title}</div>
                        <div className="text-[11px] text-[#847871]">
                          {p.paidAt ? `Payé le ${formatDateFr(p.paidAt)}` : `Échéance ${formatDateFr(camp.dueDate)}`}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2 tabular-nums">
                        <span className="font-semibold text-[#2C2420]">{formatCurrency(p.amount)}</span>
                        <span className={`rounded-md px-2 py-0.5 font-medium ${meta.className}`}>
                          {meta.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
