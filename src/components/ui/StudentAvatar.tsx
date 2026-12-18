import React from 'react';
import { getAvatarColorClass, getInitials } from '../../utils/helpers';

interface StudentAvatarProps {
  name: string;
  photoUrl?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const StudentAvatar: React.FC<StudentAvatarProps> = ({
  name,
  photoUrl,
  size = 'md',
}) => {
  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-9 h-9 text-xs',
    lg: 'w-14 h-14 text-base',
    xl: 'w-20 h-20 text-xl',
  }[size];

  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={name}
        referrerPolicy="no-referrer"
        className={`${sizeClasses} rounded-lg object-cover border border-slate-200 shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${sizeClasses} ${getAvatarColorClass(
        name
      )} rounded-lg font-display font-semibold flex items-center justify-center shrink-0 select-none border border-black/5`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </div>
  );
};
