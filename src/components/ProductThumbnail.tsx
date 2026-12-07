import React, { useState } from 'react';
import { Product } from '../types/commerce';

interface ProductThumbnailProps {
  name: string;
  imageUrl?: string;
  svgVariant: Product['svgVariant'];
  className?: string;
}

export const ProductThumbnail: React.FC<ProductThumbnailProps> = ({
  name,
  imageUrl,
  svgVariant,
  className = 'h-12 w-16',
}) => {
  const [imgError, setImgError] = useState(false);

  if (imageUrl && !imgError) {
    return (
      <div
        className={`relative overflow-hidden rounded-md border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900 shrink-0 ${className}`}
      >
        <img
          src={imageUrl}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 shrink-0 ${className}`}
      aria-label={name}
    >
      {svgVariant === 'tray' ? (
        <svg viewBox="0 0 64 48" className="h-7 w-9" fill="none" stroke="currentColor" strokeWidth="1.6">
          <rect x="8" y="16" width="48" height="18" rx="3" />
          <rect x="13" y="20" width="24" height="10" rx="1.5" strokeOpacity="0.6" />
          <rect x="41" y="20" width="10" height="10" rx="1.5" strokeOpacity="0.6" />
        </svg>
      ) : svgVariant === 'stand' ? (
        <svg viewBox="0 0 64 48" className="h-7 w-9" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M14 36h36" strokeLinecap="round" />
          <path d="M22 36l6-22h8l6 22" strokeLinejoin="round" />
          <path d="M28 14v22" strokeOpacity="0.5" />
        </svg>
      ) : (
        <svg viewBox="0 0 64 48" className="h-7 w-9" fill="none" stroke="currentColor" strokeWidth="1.6">
          <rect x="16" y="10" width="32" height="28" rx="3" />
          <path d="M16 18h32" strokeOpacity="0.6" />
          <circle cx="32" cy="28" r="5" />
        </svg>
      )}
    </div>
  );
};
