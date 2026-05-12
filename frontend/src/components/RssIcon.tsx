// src/components/RssIcon.tsx

interface Props {
  size?: number;
  className?: string;
}

// Clean RSS icon — dot + two arcs, always white, never affected by theme
export default function RssIcon({ size = 16, className = '' }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="white"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="RSS"
      style={{ color: 'white', fill: 'white' }}
    >
      {/* Dot */}
      <circle cx="2.5" cy="13.5" r="1.5" />
      {/* Inner arc */}
      <path
        d="M1 8.5 C1 8.5 4 8.5 7.5 12"
        fill="none"
        stroke="white"
        strokeWidth="1.8"
        strokeLinecap="round"
        style={{ stroke: 'white' }}
      />
      {/* Outer arc */}
      <path
        d="M1 4 C1 4 8 4 12 8 C13.5 9.5 15 12 15 15"
        fill="none"
        stroke="white"
        strokeWidth="1.8"
        strokeLinecap="round"
        style={{ stroke: 'white' }}
      />
    </svg>
  );
}
