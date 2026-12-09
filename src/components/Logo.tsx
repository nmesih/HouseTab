/** Uygulama işareti: çatı altında kapısıyla bir ev. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="var(--accent)" />
      <path
        d="M8 15.5 16 9l8 6.5V23a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1z"
        fill="none"
        stroke="var(--accent-ink)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M14 24v-4.5a2 2 0 0 1 4 0V24" fill="none" stroke="var(--accent-ink)" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}
