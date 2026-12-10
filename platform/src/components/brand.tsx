import Link from "next/link";

/** The NEX·US wordmark from the deck: heavy condensed type with a glowing lime dot. */
export function Wordmark({ className = "text-[1.6rem]", href = "/" }: { className?: string; href?: string | null }) {
  const mark = (
    <span className={`wordmark ${className}`} aria-label="NEXUS">
      <span aria-hidden>NEX</span>
      <span className="wordmark-dot" aria-hidden />
      <span aria-hidden>US</span>
    </span>
  );
  return href ? (
    <Link href={href} className="inline-flex shrink-0" aria-label="NEXUS home">
      {mark}
    </Link>
  ) : (
    mark
  );
}

export function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg className={`arrow ${className}`} width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
      <path d="M1 7h11M7.5 2.5 12 7l-4.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
