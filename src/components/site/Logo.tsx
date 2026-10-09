import { Link } from "@tanstack/react-router";

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 font-display text-lg font-bold text-foreground" aria-label="CareerPilot home">
      <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden>
        <rect width="32" height="32" rx="9" className="fill-primary" />
        <path d="M8 20 L16 8 L24 20 L16 16 Z" className="fill-primary-foreground" />
        <circle cx="16" cy="23" r="2" className="fill-primary-foreground" />
      </svg>
      CareerPilot
    </Link>
  );
}
