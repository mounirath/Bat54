import React, { useState } from 'react';
import { Building2, ChevronDown, Eye, EyeOff, Lock, User } from 'lucide-react';
import { ASSETS } from '../../data/seed';
import { PWAInstallButton } from '../ui/PWAComponents';
import { LanguageToggle } from '../ui/Common';
import { useI18n } from '../../i18n/I18nContext';

const ACCOUNT_OPTIONS = [
  { value: 'admin54', label: 'Admin54' },
  ...Array.from({ length: 40 }, (_, i) => {
    const num = String(i + 1).padStart(2, '0');
    return { value: `appt${num}`, label: `App${num}` };
  }),
];

interface LoginScreenProps {
  onLogin: (userId: string, password: string) => { ok: boolean; error?: string };
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin }) => {
  const { t, lang } = useI18n();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const result = onLogin(identifier.trim().toLowerCase(), password);
    if (!result.ok) {
      setError(
        result.error ??
          (lang === 'ar' ? 'اسم المستخدم أو كلمة المرور غير صحيحة.' : 'Identifiant ou mot de passe incorrect.')
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F2EF] lg:grid lg:grid-cols-12">
      {/* Left Architectural Showcase */}
      <div className="relative hidden overflow-hidden bg-[#2C2420] lg:col-span-7 lg:flex lg:flex-col lg:justify-between">
        <img
          src={ASSETS.facade}
          alt={t.brand}
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-[center_22%] opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#241D19]/92 via-[#241D19]/35 to-[#241D19]/45" />

        <div className="relative z-10 flex items-center justify-between p-10">
          <div className="flex items-center gap-3">
            <img
              src="/brand-logo.png"
              alt={t.brand}
              className="h-11 w-11 shrink-0 rounded-xl object-cover shadow-md"
            />
            <span className="font-display text-xl font-semibold tracking-tight text-[#FBF7F2]">
              {t.brand}
            </span>
          </div>
          <LanguageToggle />
        </div>

        <div className="relative z-10 max-w-xl p-10 pb-14">
          <h1
            className="font-display text-4xl font-semibold leading-[1.15] tracking-tight text-[#FBF7F2] xl:text-5xl"
            style={{ textWrap: 'balance' }}
          >
            {t.loginHeroTitle}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#E7DFD7]">
            {t.loginHeroDesc}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#E7DFD7]/90 tabular-nums">
            <span>{lang === 'ar' ? '40 شقة (4 في كل طابق)' : '40 appartements (4 par étage)'}</span>
            <span aria-hidden="true">·</span>
            <span>{lang === 'ar' ? 'ترجمة FR ⇄ AR' : 'Traduction FR ⇄ AR'}</span>
            <span aria-hidden="true">·</span>
            <span>{lang === 'ar' ? 'حفظ الوسائط 10 أيام' : 'Stockage médias 10 jours'}</span>
          </div>
        </div>
      </div>

      {/* Right Login Form */}
      <div className="flex min-h-screen flex-col justify-center px-5 py-10 sm:px-8 lg:col-span-5 lg:px-14">
        <div className="mx-auto w-full max-w-md">
          {/* Mobile hero strip */}
          <div className="mb-8 overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white lg:hidden">
            <div className="relative h-36 w-full">
              <img
                src={ASSETS.facade}
                alt={t.brand}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-[center_22%]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#241D19]/80 via-[#241D19]/20 to-transparent" />
              <div className="absolute end-3 top-3">
                <LanguageToggle compact />
              </div>
              <div className="absolute bottom-3 start-4 flex items-center gap-2.5 text-[#FBF7F2]">
                <img
                  src="/brand-logo.png"
                  alt={t.brand}
                  className="h-9 w-9 shrink-0 rounded-lg object-cover shadow-md"
                />
                <div>
                  <div className="font-display text-base font-semibold leading-tight">{t.brand}</div>
                  <div className="text-xs text-[#E7DFD7]">{t.tagline}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-7 shadow-sm sm:p-8">
            <div className="mb-6 flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight text-[#2C2420]">
                  {t.loginTitle}
                </h2>
                <p className="mt-1 text-sm text-[#5C514B]">{t.loginSubtitle}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <div className="hidden lg:block">
                  <LanguageToggle compact />
                </div>
                <PWAInstallButton />
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-id"
                  className="mb-1.5 block text-sm font-medium text-[#2C2420]"
                >
                  {t.identifier}
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#847871]" />
                  <select
                    id="login-id"
                    dir="ltr"
                    required
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      setError('');
                    }}
                    className={`h-11 w-full appearance-none rounded-lg border border-[#DCD7CE] bg-[#FDFCFA] ps-10 pe-10 text-sm focus:border-[#A63D32] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#A63D32]/15 ${
                      identifier ? 'text-[#2C2420]' : 'text-[#A39891]'
                    }`}
                  >
                    <option value="" disabled>
                      {lang === 'ar' ? 'اختر المستخدم…' : 'Sélectionner un utilisateur…'}
                    </option>
                    {ACCOUNT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value} className="text-[#2C2420]">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute end-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#847871]" />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-sm font-medium text-[#2C2420]"
                >
                  {t.password}
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#847871]" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-11 w-full rounded-lg border border-[#DCD7CE] bg-[#FDFCFA] ps-10 pe-11 text-sm text-[#2C2420] placeholder:text-[#A39891] focus:border-[#A63D32] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#A63D32]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute end-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[#847871] hover:bg-[#F3F2EF] hover:text-[#2C2420]"
                    aria-label={showPassword ? 'Masquer' : 'Afficher'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-[#EBCAC5] bg-[#F7EBE9] px-3.5 py-2.5 text-sm text-[#8C3127]"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="h-11 w-full rounded-lg bg-[#A63D32] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#8C3127] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A63D32]/40 focus-visible:ring-offset-2"
              >
                {t.signIn}
              </button>
            </form>

            <div className="mt-6 border-t border-[#EAE6DF] pt-4 text-xs text-[#847871]">
              <p className="flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 shrink-0 text-[#A63D32]" />
                <span>{t.noSignupNote}</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
