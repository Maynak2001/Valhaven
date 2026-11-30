"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export type NavItem = { href: string; label: string; count?: number };

// The row of pages along the top of the dashboard. It scrolls sideways on a
// phone and keeps the page you are on in view.
export default function DashboardNav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  const active = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    active.current?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [path]);

  return (
    <nav
      aria-label="Dashboard pages"
      className="-mx-6 mb-8 overflow-x-auto border-b border-red/20 px-6 [scrollbar-width:none] lg:sticky lg:top-28 lg:mx-0 lg:mb-0 lg:self-start lg:overflow-visible lg:border-b-0 lg:border-r lg:px-0 lg:pr-4 [&::-webkit-scrollbar]:hidden"
    >
      <ul className="flex w-max gap-1 lg:w-full lg:flex-col">
        {items.map((it) => {
          const on = it.href === "/dashboard" ? path === it.href : path.startsWith(it.href);
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                ref={on ? active : undefined}
                aria-current={on ? "page" : undefined}
                className={`flex items-center justify-between gap-3 whitespace-nowrap border-b-2 px-4 py-3 font-display text-sm tracking-[0.15em] transition lg:border-b-0 lg:border-l-2 lg:py-2.5 ${on ? "border-red-bright bg-red/10 text-red-bright" : "border-transparent text-paper/65 hover:bg-white/[0.04] hover:text-paper"}`}
              >
                {it.label}
                {it.count ? (
                  <span className="ml-2 rounded-full bg-black/40 px-2 text-xs tabular-nums">{it.count}</span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
