import { useEffect, useState } from 'react';
import { brand } from '../content';
import { colors } from '../config/tokens';
import { resolveLogo, type LogoSource } from '../lib/logo';

/** Platzhalter-Logo (S-Symbol) – wird ersetzt, sobald /public/assets/logo.svg oder logo.png existiert. */
export function PlaceholderS({ size = 40, title = brand.logoAlt }: { size?: number; title?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}>
      {title && <title>{title}</title>}
      <path d="M46 14c-4-4-10-6-16-5-7 1-12 6-11 12 1 5 6 8 13 10" fill="none" stroke={colors.brandDark} strokeWidth="9" strokeLinecap="round" />
      <path d="M32 31c7 2 13 5 13 11 0 7-7 12-15 12-6 0-11-2-14-6" fill="none" stroke={colors.brandLight} strokeWidth="9" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ size = 40, withName = false }: { size?: number; withName?: boolean }) {
  const [src, setSrc] = useState<LogoSource | null>(null);
  useEffect(() => {
    resolveLogo('2d').then(setSrc);
  }, []);

  const mark =
    src && src.kind !== 'placeholder' ? (
      <img src={src.url} alt={withName ? '' : brand.logoAlt} width={size} height={size} style={{ objectFit: 'contain' }} />
    ) : (
      <PlaceholderS size={size} title={withName ? '' : brand.logoAlt} />
    );

  return (
    <span className="logo">
      <span className="logo-badge">{mark}</span>
      {withName && (
        <span className="logo-name">
          <strong>stark!</strong> Regenberatung
        </span>
      )}
    </span>
  );
}
