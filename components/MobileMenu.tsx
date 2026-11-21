"use client";

import { useEffect, useState } from "react";

// Hamburger menu for small screens (the link row is hidden below `md`).
// The panel sits behind the nav bar (z-[-1] inside the fixed header), so the
// V banner and the buttons stay on top of it.
export default function MobileMenu({
  links,
  children,
}: {
  links: { label: string; href: string }[];
  children?: React.ReactNode; // e.g. the log in / dashboard button
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden"; // no page scroll behind the menu
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen((o) => !o)}
        className="btn-grey flex h-[2.4rem] w-[2.6rem] items-center justify-center"
      >
        <span className="relative block h-3.5 w-5" aria-hidden="true">
          <span
            className={`absolute left-0 h-0.5 w-5 bg-paper transition-all ${open ? "top-1.5 rotate-45" : "top-0"}`}
          />
          <span
            className={`absolute left-0 top-1.5 h-0.5 w-5 bg-paper transition-opacity ${open ? "opacity-0" : ""}`}
          />
          <span
            className={`absolute left-0 h-0.5 w-5 bg-paper transition-all ${open ? "top-1.5 -rotate-45" : "top-3"}`}
          />
        </span>
      </button>

      {open && (
        <div
          id="mobile-menu"
          className="fixed inset-0 z-[-1] overflow-y-auto bg-black/95 px-6 pb-10 pt-40"
          onClick={() => setOpen(false)}
        >
          <ul className="mx-auto max-w-sm">
            {links.map((l) => (
              <li key={l.href} className="border-b border-paper/15">
                <a
                  href={l.href}
                  className="font-display block py-4 text-center text-3xl tracking-[0.12em] text-paper transition hover:text-red-bright"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          {children && <div className="mx-auto mt-8 flex max-w-sm justify-center">{children}</div>}
        </div>
      )}
    </div>
  );
}
