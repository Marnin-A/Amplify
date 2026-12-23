import { cn } from '@/lib/utils';

/**
 * Flat mid-century poster corner graphic stamps inspired by the UG Market reference artwork.
 * Rendered as pure inline SVGs so zero external image requests or inline CSS are required.
 */
export function CornerVinylBottlesMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 88 88"
      className={cn('h-full w-full', className)}
      aria-hidden="true"
      focusable="false"
    >
      <rect width="88" height="88" fill="#25659E" />
      {/* Left level meter bottle (mint) */}
      <rect x="18" y="30" width="22" height="44" rx="5" fill="#78C79B" stroke="#17202E" strokeWidth="3" />
      <rect x="23" y="21" width="12" height="10" rx="2" fill="#F4E6D4" stroke="#17202E" strokeWidth="3" />
      <path d="M29 21 L29 12" stroke="#F4E6D4" strokeWidth="4" strokeLinecap="round" />
      <text x="29" y="57" textAnchor="middle" fill="#17202E" fontSize="15" fontWeight="900" fontFamily="monospace">
        U
      </text>
      {/* Right level meter bottle (vermilion) */}
      <rect x="48" y="30" width="22" height="44" rx="5" fill="#E53B1E" stroke="#17202E" strokeWidth="3" />
      <rect x="53" y="21" width="12" height="10" rx="2" fill="#F4E6D4" stroke="#17202E" strokeWidth="3" />
      <path d="M59 21 L59 12" stroke="#F4E6D4" strokeWidth="4" strokeLinecap="round" />
      <text x="59" y="57" textAnchor="middle" fill="#F4E6D4" fontSize="15" fontWeight="900" fontFamily="monospace">
        G
      </text>
      <rect x="12" y="76" width="64" height="4" fill="#17202E" />
    </svg>
  );
}

export function CornerCassetteMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 88"
      className={cn('h-full w-full', className)}
      aria-hidden="true"
      focusable="false"
    >
      <rect width="180" height="88" fill="#17202E" />
      {/* Stylized horizontal studio tape / roll drum */}
      <rect x="34" y="18" width="108" height="52" rx="8" fill="#E53B1E" stroke="#F4E6D4" strokeWidth="2.5" />
      <circle cx="38" cy="44" r="26" fill="#F089A3" stroke="#17202E" strokeWidth="3" />
      <circle cx="38" cy="44" r="9" fill="#17202E" />
      <circle cx="38" cy="44" r="3" fill="#F4E6D4" />
      <line x1="74" y1="30" x2="128" y2="30" stroke="#F4E6D4" strokeWidth="3" strokeLinecap="round" />
      <line x1="74" y1="44" x2="120" y2="44" stroke="#F4E6D4" strokeWidth="3" strokeLinecap="round" />
      <line x1="74" y1="58" x2="128" y2="58" stroke="#F4E6D4" strokeWidth="3" strokeLinecap="round" />
      {/* Twisted knot / signal tail */}
      <polygon points="142,44 166,28 160,44 166,60" fill="#E53B1E" stroke="#F4E6D4" strokeWidth="2" />
    </svg>
  );
}

export function FooterWaveFishMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 220 90"
      className={cn('h-full w-full', className)}
      aria-hidden="true"
      focusable="false"
    >
      <rect width="220" height="90" fill="#17202E" />
      {/* Stylized mint sonic-fin emblem echoing the lower-left poster print motif */}
      <path
        d="M16 42 L76 26 L138 22 L198 16 L198 74 L138 68 L76 62 L16 48 Z"
        fill="#78C79B"
        stroke="#17202E"
        strokeWidth="3"
      />
      <polygon points="130,22 152,6 184,14 184,22" fill="#F4E6D4" stroke="#17202E" strokeWidth="2.5" />
      <circle cx="96" cy="44" r="10" fill="#F4E6D4" stroke="#17202E" strokeWidth="3" />
      <circle cx="96" cy="44" r="4" fill="#17202E" />
      <path d="M16 45 L62 45" stroke="#17202E" strokeWidth="3" />
      <path d="M120 33 C130 39 130 51 120 57" fill="none" stroke="#17202E" strokeWidth="3" strokeLinecap="round" />
      <path d="M138 30 C148 39 148 51 138 60" fill="none" stroke="#17202E" strokeWidth="3" strokeLinecap="round" />
      <line x1="158" y1="35" x2="158" y2="55" stroke="#17202E" strokeWidth="3" strokeLinecap="round" />
      <line x1="168" y1="30" x2="168" y2="60" stroke="#17202E" strokeWidth="3" strokeLinecap="round" />
      <line x1="178" y1="38" x2="178" y2="52" stroke="#17202E" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

const STAMP_TONES = [
  'bg-poster-blue text-poster-cream',
  'bg-poster-vermilion text-poster-paper',
  'bg-poster-mint text-poster-navy',
  'bg-poster-navy text-poster-pink',
  'bg-poster-pink text-poster-navy',
  'bg-poster-amber text-poster-navy'
] as const;

export function ArtistMonogramStamp({
  name,
  className
}: {
  name: string;
  className?: string;
}) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const initials =
    words.length >= 2
      ? `${words[0]?.[0] ?? ''}${words[1]?.[0] ?? ''}`.toUpperCase()
      : name.slice(0, 2).toUpperCase();

  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  const toneClass = STAMP_TONES[hash % STAMP_TONES.length] ?? STAMP_TONES[0];

  return (
    <div
      className={cn(
        'flex h-12 w-12 shrink-0 items-center justify-center rounded-[4px] border-2 border-poster-navy font-display text-lg uppercase shadow-poster-sm',
        toneClass,
        className
      )}
      aria-hidden="true"
    >
      {initials}
    </div>
  );
}
