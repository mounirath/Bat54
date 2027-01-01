import React, { useState } from 'react';
import { Building2, ChevronDown, ChevronUp, Eye, EyeOff, Lock, User } from 'lucide-react';
import { UserAccount } from '../../types';
import { ASSETS } from '../../data/seed';
import { PWAInstallButton } from '../ui/PWAComponents';

interface LoginScreenProps {
  users: UserAccount[];
  onLogin: (userId: string, password: string) => { ok: boolean; error?: string };
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ users, onLogin }) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [showDemo, setShowDemo] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const result = onLogin(identifier.trim().toLowerCase(), password);
    if (!result.ok) {
      setError(result.error ?? 'Identifiant ou mot de passe incorrect.');
    }
  };

  const quickFill = (id: string, pwd: string) => {
    setIdentifier(id);
    setPassword(pwd);
    setError('');
  };

  const tenantSamples = users.filter((u) => u.role === 'tenant').slice(0, 4);

  return (
    <div className="min-h-screen bg-[#F3F2EF] lg:grid lg:grid-cols-12">
      {/* Left Architectural Showcase */}
      <div className="relative hidden overflow-hidden bg-[#2C2420] lg:col-span-7 lg:flex lg:flex-col lg:justify-between">
        <img
          src={ASSETS.facade}
          alt="Façade du Bâtiment 54"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#241D19]/92 via-[#241D19]/35 to-[#241D19]/45" />

        <div className="relative z-10 flex items-center gap-3 p-10">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#A63D32] font-display text-lg font-bold text-[#FBF7F2]">
            54
          </div>
          <span className="font-display text-xl font-semibold tracking-tight text-[#FBF7F2]">
            Bâtiment 54
          </span>
        </div>

        <div className="relative z-10 max-w-xl p-10 pb-14">
          <h1
            className="font-display text-4xl font-semibold leading-[1.12] tracking-tight text-[#FBF7F2] xl:text-5xl"
            style={{ textWrap: 'balance' }}
          >
            La vie de votre immeuble, réunie au même endroit.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#E7DFD7]">
            Échangez avec vos voisins, suivez les travaux en cours, consultez vos cotisations
            et restez informés des annonces du syndic depuis un espace privé réservé aux 40 appartements.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#E7DFD7]/90 tabular-nums">
            <span>40 appartements</span>
            <span aria-hidden="true">·</span>
            <span>Accès privé sur identifiant</span>
            <span aria-hidden="true">·</span>
            <span>Purge auto des messages à 10 jours</span>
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
                alt="Bâtiment 54"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#241D19]/80 via-[#241D19]/20 to-transparent" />
              <div className="absolute bottom-3 left-4 flex items-center gap-2.5 text-[#FBF7F2]">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#A63D32] font-display text-sm font-bold">
                  54
                </span>
                <div>
                  <div className="font-display text-base font-semibold leading-tight">Bâtiment 54</div>
                  <div className="text-xs text-[#E7DFD7]">40 appartements · Espace privé</div>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-7 shadow-sm sm:p-8">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight text-[#2C2420]">
                  Connexion
                </h2>
                <p className="mt-1 text-sm text-[#5C514B]">
                  Accès réservé aux résidents et au syndic.
                </p>
              </div>
              <PWAInstallButton />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-id"
                  className="mb-1.5 block text-sm font-medium text-[#2C2420]"
                >
                  Identifiant
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#847871]" />
                  <input
                    id="login-id"
                    type="text"
                    autoComplete="username"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="ex : appt01 ou admin54"
                    className="h-11 w-full rounded-lg border border-[#DCD7CE] bg-[#FDFCFA] pl-10 pr-3.5 text-sm text-[#2C2420] placeholder:text-[#A39891] focus:border-[#A63D32] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#A63D32]/15"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-sm font-medium text-[#2C2420]"
                >
                  Mot de passe
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#847871]" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Votre mot de passe"
                    className="h-11 w-full rounded-lg border border-[#DCD7CE] bg-[#FDFCFA] pl-10 pr-11 text-sm text-[#2C2420] placeholder:text-[#A39891] focus:border-[#A63D32] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#A63D32]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[#847871] hover:bg-[#F3F2EF] hover:text-[#2C2420]"
                    aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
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
                Se connecter
              </button>
            </form>

            <div className="mt-6 border-t border-[#EAE6DF] pt-4 text-xs text-[#847871]">
              <p className="flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 shrink-0 text-[#A63D32]" />
                <span>
                  Aucune inscription libre. En cas d’oubli, contactez le syndic pour réinitialiser votre accès.
                </span>
              </p>
            </div>
          </div>

          {/* Discreet demo accounts helper */}
          <div className="mt-4 rounded-xl border border-[#E5E2DC] bg-[#FBF7F2]">
            <button
              type="button"
              onClick={() => setShowDemo((prev) => !prev)}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-medium text-[#5C514B] hover:text-[#2C2420]"
            >
              <span>Afficher les comptes de démonstration</span>
              {showDemo ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {showDemo && (
              <div className="border-t border-[#EAE1D5] px-4 pb-4 pt-3 text-xs text-[#5C514B]">
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => quickFill('admin54', 'Bâtiment54')}
                    className="flex w-full items-center justify-between rounded-lg border border-[#EAE1D5] bg-white px-3 py-2 text-left transition-colors hover:border-[#A63D32]/40"
                  >
                    <span>
                      <strong className="text-[#2C2420]">Syndic (Admin)</strong> · admin54
                    </span>
                    <span className="font-mono text-[#847871]">Bâtiment54</span>
                  </button>
                  {tenantSamples.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => quickFill(u.id, u.password)}
                      className="flex w-full items-center justify-between rounded-lg border border-[#EAE1D5] bg-white px-3 py-2 text-left transition-colors hover:border-[#A63D32]/40"
                    >
                      <span className="truncate pr-2">
                        <strong className="text-[#2C2420]">{u.fullName}</strong> · {u.id}
                      </span>
                      <span className="shrink-0 font-mono text-[#847871]">{u.password}</span>
                    </button>
                  ))}
                  <p className="pt-1 text-[11px] text-[#847871]">
                    Les 40 comptes <span className="font-mono">appt01</span> à <span className="font-mono">appt40</span> partagent le mot de passe initial <span className="font-mono">voisin54</span>.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
