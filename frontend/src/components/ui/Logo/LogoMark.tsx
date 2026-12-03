// Slotly app icon — emerald rounded square with the "interlocking slots" mark.
// Geometry taken from the Figma symbol (36×36).
export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <path
        d="M27.9 0H8.1C3.62649 0 0 3.62649 0 8.1V27.9C0 32.3735 3.62649 36 8.1 36H27.9C32.3735 36 36 32.3735 36 27.9V8.1C36 3.62649 32.3735 0 27.9 0Z"
        fill="#16A37B"
      />
      <g transform="translate(7.2 8.1)">
        <path
          d="M17.1 2.7H8.1C0.9 2.7 0.9 9.9 8.1 9.9H13.5"
          stroke="#fff"
          strokeWidth="5.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M8.09998 9.90001H13.5C20.7 9.90001 20.7 17.1 13.5 17.1H4.49998"
          stroke="#fff"
          strokeWidth="5.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
