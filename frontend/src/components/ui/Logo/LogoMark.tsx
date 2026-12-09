import { useId } from "react";

export function LogoMark({ size = 36 }: { size?: number }) {
  const id = `logo${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const bg = `${id}-bg`;
  const shine = `${id}-shine`;

  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={bg} x1="4" y1="2" x2="32" y2="34" gradientUnits="userSpaceOnUse">
          <stop stopColor="#22C493" />
          <stop offset="1" stopColor="#0B6E52" />
        </linearGradient>
        <linearGradient id={shine} x1="18" y1="0" x2="18" y2="18" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fff" stopOpacity="0.28" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect width="36" height="36" rx="10.5" fill={`url(#${bg})`} />
      <rect width="36" height="18" rx="10.5" fill={`url(#${shine})`} />

      <rect x="8" y="8.5" width="12" height="5" rx="2.5" fill="#fff" fillOpacity="0.6" />
      <rect x="8" y="15.5" width="20" height="5" rx="2.5" fill="#fff" />
      <rect x="16" y="22.5" width="12" height="5" rx="2.5" fill="#fff" fillOpacity="0.6" />

      <circle cx="25.5" cy="11" r="2.75" fill="#FFC857" />
      <circle cx="10.5" cy="25" r="2.75" fill="#fff" fillOpacity="0.35" />
    </svg>
  );
}
