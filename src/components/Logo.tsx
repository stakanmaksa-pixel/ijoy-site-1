import Link from "next/link";

export function Logo({
  variant = "dark",
  className = "",
}: {
  variant?: "dark" | "light";
  className?: string;
}) {
  const src = variant === "light" ? "/brand/logo-light.svg" : "/brand/logo.svg";
  return (
    <Link href="/" className={`flex shrink-0 items-center ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- локальный векторный логотип */}
      <img src={src} alt="Айджой" className="h-8 w-auto shrink-0 sm:h-9" />
    </Link>
  );
}
