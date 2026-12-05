export function BeanMark({ size = 40, className = '' }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#1B7A45" />
      <g transform="translate(32 36) rotate(-16)">
        <ellipse cx="0" cy="0" rx="16" ry="11" fill="#F4FBF6" />
        <path d="M-10 1.5 Q 0 -5 10 1.5" fill="none" stroke="#1B7A45" strokeWidth="1.6" strokeLinecap="round" />
      </g>
      <g transform="translate(42 18) rotate(28)">
        <ellipse cx="0" cy="0" rx="7" ry="3.4" fill="#D7F09A" />
        <ellipse cx="5" cy="-2" rx="4.2" ry="2.4" fill="#E7F8C8" />
      </g>
    </svg>
  )
}
