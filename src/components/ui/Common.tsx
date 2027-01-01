import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { UserAccount } from '../../types';
import { getInitials } from '../../utils/format';

interface AvatarProps {
  user?: UserAccount;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showPresence?: boolean;
  label?: string;
  color?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'h-7 w-7 text-[11px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-10 w-10 text-xs',
  lg: 'h-12 w-12 text-sm',
  xl: 'h-16 w-16 text-lg',
};

const DOT_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'h-2 w-2 border',
  sm: 'h-2.5 w-2.5 border-[1.5px]',
  md: 'h-3 w-3 border-2',
  lg: 'h-3.5 w-3.5 border-2',
  xl: 'h-4 w-4 border-2',
};

export const Avatar: React.FC<AvatarProps> = ({
  user,
  size = 'md',
  showPresence = false,
  label,
  color,
}) => {
  const initials = label ? getInitials(label) : user ? getInitials(user.fullName) : 'B5';
  const bgColor = color ?? user?.avatarColor ?? '#8C3B30';

  return (
    <div className="relative inline-flex shrink-0 select-none">
      <div
        className={`${SIZE_CLASSES[size]} flex items-center justify-center rounded-full font-display font-semibold tracking-tight text-[#FBF7F2]`}
        style={{ backgroundColor: bgColor }}
        aria-label={user?.fullName ?? label ?? 'Utilisateur'}
      >
        {initials}
      </div>
      {showPresence && user && (
        <span
          title={user.isOnline ? 'En ligne' : 'Hors ligne'}
          className={`${DOT_CLASSES[size]} absolute -bottom-0.5 -right-0.5 rounded-full border-white ${
            user.isOnline ? 'bg-[#218358]' : 'bg-[#B6ACA5]'
          }`}
        />
      )}
    </div>
  );
};

interface MediaFrameProps {
  src: string;
  alt: string;
  type?: 'image' | 'video';
  className?: string;
}

export const MediaFrame: React.FC<MediaFrameProps> = ({
  src,
  alt,
  type = 'image',
  className = 'w-full max-h-[420px] object-cover',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div className="flex h-48 w-full flex-col items-center justify-center gap-2 bg-[#FBF7F2] px-4 text-center text-[#847871]">
        <ImageOff className="h-6 w-6 stroke-[1.6]" />
        <span className="text-xs">{alt || 'Média indisponible'}</span>
      </div>
    );
  }

  if (type === 'video') {
    return (
      <video
        src={src}
        controls
        playsInline
        preload="metadata"
        onError={() => setFailed(true)}
        className={`${className} bg-[#2C2420]`}
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
};
