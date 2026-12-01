interface LogoProps {
  size?: number;
  className?: string;
}

/**
 * Grimoire emblem — an open spellbook with a rising star.
 * Uses the app palette: indigo (#4255FF) and gold (#FFCD1F).
 */
export default function Logo({ size = 32, className = '' }: LogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Grimoire logo"
      role="img"
    >
      {/* Halo */}
      <circle cx="24" cy="24" r="21" stroke="#2E3856" strokeWidth="1.5" opacity="0.6" />

      {/* Open book */}
      <path
        d="M24 34C24 34 19 30.5 12.5 30.5V13.5C19 13.5 24 16.5 24 16.5C24 16.5 29 13.5 35.5 13.5V30.5C29 30.5 24 34 24 34Z"
        fill="#1A1D3D"
        stroke="#4255FF"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Spine */}
      <path
        d="M24 16.5V34"
        stroke="#4255FF"
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      {/* Rising star */}
      <path
        d="M24 4.5L26.2 10.3L32 12.5L26.2 14.7L24 20.5L21.8 14.7L16 12.5L21.8 10.3L24 4.5Z"
        fill="#FFCD1F"
      />

      {/* Page lines */}
      <path
        d="M15.5 19.5H20M15.5 23.5H20M15.5 27.5H19M28 19.5H32.5M28 23.5H32.5M29 27.5H32.5"
        stroke="#586380"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.8"
      />
    </svg>
  );
}
