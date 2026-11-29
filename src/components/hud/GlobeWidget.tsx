export function GlobeWidget({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const cls = size === 'sm' ? 'w-14 h-14' : 'w-36 h-36';
  return (
    <svg
      viewBox="0 0 140 140"
      className={`${cls} text-primary shrink-0`}
      aria-label="Rotating wireframe telemetry globe"
    >
      <circle cx="70" cy="70" r="56" fill="none" stroke="currentColor" strokeWidth="1" strokeOpacity="0.35" />
      <ellipse cx="70" cy="70" rx="56" ry="20" fill="none" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.45" />
      <ellipse cx="70" cy="70" rx="56" ry="38" fill="none" stroke="currentColor" strokeWidth="0.7" strokeOpacity="0.3" />
      <g className="globe-spin">
        <ellipse cx="70" cy="70" rx="22" ry="56" fill="none" stroke="currentColor" strokeWidth="1" strokeOpacity="0.6" />
        <ellipse cx="70" cy="70" rx="42" ry="56" fill="none" stroke="currentColor" strokeWidth="0.8" strokeOpacity="0.4" />
        <line x1="70" y1="14" x2="70" y2="126" stroke="currentColor" strokeWidth="0.8" strokeOpacity="0.5" />
        <circle cx="96" cy="46" r="2.5" fill="currentColor" />
        <circle cx="44" cy="88" r="2" fill="currentColor" />
      </g>
      <line x1="14" y1="70" x2="126" y2="70" stroke="currentColor" strokeWidth="0.8" strokeOpacity="0.4" />
    </svg>
  );
}
