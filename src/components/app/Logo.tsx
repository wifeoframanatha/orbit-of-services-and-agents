export const APP_NAME = "Company Manager";

export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="oklch(0.5 0.17 258)" />
      <path d="M9 8v16M9 16l9-8M12.5 13l7 11" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="23" cy="10" r="2.4" fill="oklch(0.82 0.13 195)" />
    </svg>
  );
}
