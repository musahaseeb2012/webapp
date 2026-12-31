"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { navigation } from "@/lib/site";
import { Logo } from "./logo";
import { ScrollCar } from "./scroll-car";

export function Header() {
  const pathname = usePathname();
  /** Storing the path that opened the menu closes it automatically on navigation. */
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpenOn(null);
      toggle.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const current = (href: string) => (pathname === href ? "page" : pathname.startsWith(`${href}/`) ? "true" : undefined);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ground">
      <div className="wrap flex h-16 items-center justify-between gap-6">
        <Link href="/" aria-label="Second Owner, home"><Logo /></Link>
        <nav aria-label="Main" className="hidden items-center gap-7 lg:flex">
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={current(item.href)}
              className="flex h-16 items-center border-b-2 border-transparent text-[0.95rem] text-muted hover:text-ink aria-[current]:border-lamp aria-[current]:text-ink"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <Link href="/search" aria-label="Search" className="grid size-11 place-items-center rounded text-ink hover:bg-raised">
            <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
              <circle cx="8.5" cy="8.5" r="5.75" /><path d="m13 13 5 5" strokeLinecap="round" />
            </svg>
          </Link>
          <button
            ref={toggle}
            type="button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpenOn(open ? null : pathname)}
            className="-mr-2 grid size-11 place-items-center rounded hover:bg-raised lg:hidden"
          >
            <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
            <svg viewBox="0 0 20 20" className="size-5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
              <path d={open ? "m4 4 12 12M16 4 4 16" : "M2 6h16M2 14h16"} />
            </svg>
          </button>
        </div>
      </div>
      <nav id="mobile-menu" aria-label="Mobile" hidden={!open} className="border-t border-line lg:hidden">
        <ul className="wrap py-3">
          {navigation.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={current(item.href)}
                className="block py-3 text-xl font-semibold text-muted aria-[current]:text-ink"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <ScrollCar />
    </header>
  );
}
