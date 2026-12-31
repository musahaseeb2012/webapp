import { site } from "@/lib/site";

export function Logo() {
  return (
    <span className="flex items-center gap-2.5 text-xl font-bold tracking-tight [font-stretch:118%]">
      <svg viewBox="0 0 48 32" className="h-5 w-7.5 shrink-0" aria-hidden="true">
        <path className="logo-lamp" d="M1 22C11 6 29 1 47 1 45 17 29 27 5 31Z" fill="var(--color-lamp)" />
      </svg>
      {site.name}
    </span>
  );
}
