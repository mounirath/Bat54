import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      {variant === 'card' ? (
        <button
          type="button"
          onClick={handleClick}
          className="flex w-full items-center gap-3 rounded-xl border border-[#EAE1D5] bg-[#FBF7F2] px-3.5 py-2.5 text-left transition-colors hover:bg-[#F4EDE4]"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#A63D32] text-[#FBF7F2]">
            <Smartphone className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-[#2C2420]">
              Installer l’application
            </span>
            <span className="block truncate text-xs text-[#847871]">
              Accès rapide hors ligne
            </span>
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-[#EAE1D5] bg-[#FBF7F2] px-3 text-xs font-medium text-[#2C2420] transition-colors hover:bg-[#F2E9DE]"
          title="Installer Bâtiment 54 sur votre appareil"
        >
          <Download className="h-3.5 w-3.5 text-[#A63D32]" />
          <span className="hidden sm:inline">Installer</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/45 p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#2C2420]">
                  Installer Bâtiment 54
                </h3>
                <p className="mt-1 text-xs text-[#847871]">
                  {isIOS
                    ? 'Sur iPhone ou iPad (Safari)'
                    : 'Sur ordinateur ou mobile'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5C514B] hover:bg-[#F3F2EF]"
                aria-label="Fermer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#5C514B]">
              {isIOS ? (
                <>
                  <p>1. Touchez le bouton <strong>Partager</strong> dans la barre Safari.</p>
                  <p>2. Faites défiler puis sélectionnez <strong>Sur l’écran d’accueil</strong>.</p>
                  <p>3. Validez avec <strong>Ajouter</strong> pour ouvrir Bâtiment 54 comme une application.</p>
                </>
              ) : (
                <>
                  <p>1. Ouvrez le menu de votre navigateur (icône à droite de la barre d’adresse).</p>
                  <p>2. Sélectionnez <strong>Installer Bâtiment 54</strong> ou <strong>Ajouter à l’écran d’accueil</strong>.</p>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-lg bg-[#A63D32] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#8C3127]"
            >
              Compris
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 left-4 z-50 flex items-center gap-2 rounded-lg border border-[#EAE1D5] bg-[#2C2420] px-3.5 py-2 text-xs font-medium text-[#FBF7F2] shadow-lg lg:bottom-4">
      <WifiOff className="h-3.5 w-3.5 text-[#E3A05B]" />
      <span>Mode hors ligne — Données locales utilisées</span>
    </div>
  );
};
