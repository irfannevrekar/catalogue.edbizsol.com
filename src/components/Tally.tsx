const inks = ["var(--color-brand-green)", "currentColor", "var(--color-brand-blue)"];

/** The category number, counted in strokes. */
export function Tally({ count }: { count: number }) {
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${count * 15 + 24} 34`}
      className="h-[1.9rem] w-auto"
      fill="none"
      strokeWidth="8.5"
      strokeLinecap="round"
    >
      {Array.from({ length: count }, (_, i) => (
        <path key={i} d={`M${6 + i * 15} 28.5 Q${15 + i * 15} 19 ${23 + i * 15} 5.5`} stroke={inks[i % 3]} />
      ))}
    </svg>
  );
}
