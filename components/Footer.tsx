import { navLinks, site } from "@/lib/site";
import { SITE_VERSION } from "@/lib/updates";

export default function Footer() {
  return (
    <footer className="mt-auto bg-black">
      <div className="mx-auto max-w-6xl px-6 py-14 text-center">
        <ul className="flex flex-wrap justify-center gap-x-8 gap-y-2">
          {navLinks.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                className="font-display text-sm tracking-[0.18em] text-paper hover:text-red-bright"
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-xs text-ash/70">
          Version {SITE_VERSION}. {site.name} is a private fan page. Not affiliated with Iron Gate
          Studio, Iron Gate AB or Coffee Stain Publishing.
        </p>
      </div>
    </footer>
  );
}
