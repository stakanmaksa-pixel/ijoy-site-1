import Link from "next/link";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`flex shrink-0 items-center ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- локальный векторный логотип */}
      <img
        src="/brand/logo-macbook.svg"
        alt="Айджой"
        width={850}
        height={520}
        className="h-16 w-auto shrink-0 sm:h-18"
      />
    </Link>
  );
}
