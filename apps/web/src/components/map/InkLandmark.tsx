// Original decorative illustration, not a verified real landmark or reused third-party artwork.
export function InkLandmark({ x, y }: { x: number; y: number }) {
  return (
    <g
      transform={`translate(${x} ${y})`}
      className="ink-landmark"
      pointerEvents="none"
      opacity=".45"
    >
      <g
        fill="none"
        stroke="#53675b"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M-55 16 Q0 10 55 16" strokeWidth="1" />
        <path d="M-37 9V-28H37V9M-44-28L0-52L44-28Z" strokeWidth="1.6" />
        <path
          d="M-39-25L0-46L39-25M-29 9V-20M-9 9V-20M11 9V-20M29 9V-20"
          strokeWidth=".8"
        />
        <path
          d="M-53 8Q-59-16-51-38M-55-20Q-73-29-65-45Q-45-48-45-27M53 9Q61-9 55-31M55-17Q41-29 51-40Q71-35 63-20"
          strokeWidth="1.3"
        />
      </g>
      <text y="36" textAnchor="middle" fill="#53675b" fontSize="11">
        동네 풍경 · 스타일 예시
      </text>
    </g>
  );
}
