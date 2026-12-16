import Image from "next/image";
import Link from "next/link";
import BossCards from "@/components/BossCards";
import CopyButton from "@/components/CopyButton";
import ScreenshotGallery from "@/components/ScreenshotGallery";
import CrewGrid from "@/components/CrewGrid";
import Reveal from "@/components/Reveal";
import SectionHead from "@/components/SectionHead";
import { firstImage, firstVideo, listImages, slug } from "@/lib/assets";
import { getBosses, getCrew, getScreenshots } from "@/lib/data";
import { rules, site, steps } from "@/lib/site";

export default async function Home() {
  const [bosses, crew, uploaded] = await Promise.all([getBosses(), getCrew(), getScreenshots()]);
  const defeated = bosses.filter((b) => b.defeated).length;

  // Optional artwork. Drop files into public/ to fill each slot.
  const heroVideo = firstVideo("images/v1");
  const heroArt = firstImage("images/hero-art"); // transparent characters PNG
  const crewBg = "/images/MistlandsArt3.jpg";
  const communityImage = firstImage("images/community");
  // Pictures the crew added on the dashboard, then any files in public/screenshots.
  const screenshots = [
    ...uploaded.map((s) => ({
      src: `/api/screenshot/${s.id}`,
      thumb: `/api/screenshot/${s.id}?s=t`,
      caption: s.caption,
      by: s.by,
    })),
    ...listImages("screenshots").map((src) => ({ src })),
  ];
  const artwork = [
    { src: "/images/ValheimArt3.jpg", caption: "Valheim" },
    { src: "/images/MistlandsArt3.jpg", caption: "The Mistlands" },
    { src: "/images/Deep North Art 3.jpg", caption: "Deep North" },
    { src: "/images/Valheim Campfire.png", caption: "Around the campfire" },
  ];
  const crewWithImages = crew.map((m) => ({
    ...m,
    image: m.image ?? firstImage(`crew/${slug(m.name)}`),
  }));

  return (
    <main id="top" className="flex-1 bg-black">
      <noscript>
        <style>{".reveal{opacity:1!important;transform:none!important}"}</style>
      </noscript>
      {/* HERO */}
      <section className="relative isolate flex min-h-[100svh] flex-col items-center justify-center overflow-hidden">
        {heroVideo && (
          // Muted + playsInline so browsers allow autoplay. Hidden for users
          // who prefer reduced motion; the plain dark background shows.
          <video
            className="absolute inset-0 -z-10 h-full w-full object-cover sepia-[.35] motion-reduce:hidden"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            aria-hidden="true"
          >
            <source src={heroVideo} type={heroVideo.endsWith("webm") ? "video/webm" : "video/mp4"} />
          </video>
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#1a0f06]/60 via-[#2a1608]/15 to-[#100b07]" />
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_45%,transparent_35%,rgba(16,11,7,0.75)_100%)]" />

        <div className="px-6 pb-24 pt-24 text-center">
          <h1>
            <Image
              src="/images/logo-valhaven.png"
              alt={site.name}
              width={2752}
              height={1536}
              priority
              sizes="(min-width: 1024px) 800px, 90vw"
              className="mx-auto h-auto w-full max-w-3xl drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)]"
            />
          </h1>

          <p className="mx-auto mt-6 max-w-xl font-serif text-2xl italic text-paper/90 drop-shadow-[0_2px_6px_rgba(0,0,0,0.7)] sm:text-3xl">
            &ldquo;{site.tagline}&rdquo;
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4 sm:gap-5">
            <a href="#connect" className="btn-red min-w-44 justify-center">
              Join the crew
            </a>
            <a href="#crew" className="btn-ghost min-w-44 justify-center">
              Meet the crew
            </a>
            <a href="#bosses" className="btn-ghost min-w-44 justify-center">
              Boss progress
            </a>
          </div>

          {/* Info row, where the official site shows platform icons */}
          <div className="mx-auto mt-10 flex max-w-3xl items-center gap-5">
            <span className="h-px flex-1 bg-gradient-to-r from-transparent to-red-bright/60" />
            <p className="font-display text-sm tracking-[0.3em] text-paper/80">
              Private server · {crew.length} players · World: {site.world}
            </p>
            <span className="h-px flex-1 bg-gradient-to-l from-transparent to-red-bright/60" />
          </div>

          {heroArt && (
            <Image
              src={heroArt}
              alt=""
              width={900}
              height={500}
              className="mx-auto mt-6 h-auto w-full max-w-md"
            />
          )}
        </div>
        <a
          href="#about"
          aria-label="Scroll down"
          className="absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 font-display text-[0.65rem] tracking-[0.4em] text-paper/60 transition hover:text-red-bright"
        >
          Scroll
          <span className="h-10 w-px animate-pulse bg-gradient-to-b from-red-bright to-transparent" />
        </a>
      </section>

      {/* STATS: a strip of numbers right under the hero */}
      <section aria-label="At a glance" className="relative border-y border-paper/10 bg-[#0d0907]">
        <dl className="mx-auto grid max-w-6xl grid-cols-2 divide-paper/10 px-6 sm:grid-cols-4 sm:divide-x">
          {[
            [String(crew.length), "Players"],
            [`${defeated}/${bosses.length}`, "Bosses down"],
            [String(screenshots.length || artwork.length), "Pictures"],
            [site.world, "World"],
          ].map(([n, l]) => (
            <div key={l} className="flex flex-col-reverse px-4 py-8 text-center">
              <dt className="mt-2 font-display text-xs tracking-[0.3em] text-ash/60">{l}</dt>
              <dd className="h-rune truncate text-4xl text-red-bright sm:text-5xl">{n}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ABOUT: text on one side, a framed picture on the other */}
      <section id="about" className="relative overflow-hidden bg-[radial-gradient(ellipse_at_0%_0%,#2a1e11,#000_65%)] py-24 sm:py-32">
        <div className="mx-auto max-w-6xl px-6">
          <Reveal>
            <SectionHead no="I" label="The hall" title={`Welcome to ${site.name}`} />
          </Reveal>
          <div className="mt-16 grid items-center gap-14 lg:grid-cols-[1fr_1.05fr]">
            <Reveal>
              <p className="font-serif text-2xl leading-relaxed text-paper/85 first-letter:float-left first-letter:mr-3 first-letter:text-7xl first-letter:font-medium first-letter:leading-[0.8] first-letter:text-red-bright">
                {site.tagline} {crew.length} of us play here, building bases, sailing to new lands and taking on the
                bosses one at a time. It is a private world, so everything on this page is just for the crew.
              </p>
              <ul className="mt-10 grid gap-3 sm:grid-cols-3">
                {[
                  ["Build", "Halls, farms and harbours made together.", "M14 4l6 6-3 3-6-6zM11 7L4 14l6 6 7-7"],
                  ["Sail", "New lands, one longship at a time.", "M12 3v14M12 4c4 2 6 6 6 11H12M12 7c-3 2-5 5-5 8h5M4 19c3 2 13 2 16 0"],
                  ["Fight", "Every boss, together, in order.", "M5 19L19 5M14 5h5v5M5 5l14 14M5 10V5h5"],
                ].map(([t, d, path]) => (
                  <li key={t} className="panel p-5 text-center">
                    <svg viewBox="0 0 24 24" className="mx-auto h-7 w-7 text-red-bright" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d={path} />
                    </svg>
                    <p className="font-display mt-3 text-xl tracking-[0.15em] text-paper">{t}</p>
                    <p className="mt-1 text-sm text-ash/80">{d}</p>
                  </li>
                ))}
              </ul>
            </Reveal>
            <Reveal delay={150}>
              <div className="relative">
                <div className="absolute -right-3 -top-3 h-full w-full border border-red/60 sm:-right-5 sm:-top-5" aria-hidden="true" />
                <div className="relative aspect-[4/3] overflow-hidden ring-1 ring-red/30">
                  <Image
                    src="/images/Valheim%20Campfire.png"
                    alt="The crew around a campfire"
                    fill
                    sizes="(min-width: 1024px) 560px, 100vw"
                    className="object-cover sepia-[.25]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#100b07]/70 via-transparent to-transparent" />
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* CREW: portrait cards */}
      <section id="crew" className="relative isolate overflow-hidden py-24 sm:py-32">
        <Image src={crewBg} alt="" fill sizes="100vw" className="-z-10 object-cover" />
        <div className="absolute inset-0 -z-10 bg-black/75" />
        <div className="mx-auto max-w-6xl px-6">
          <Reveal>
            <SectionHead no="II" label="The crew" title="Who sails with us">
              {crew.length} players, one world. Everyone has a role.
            </SectionHead>
          </Reveal>
          <Reveal className="mt-14" delay={100}>
            <CrewGrid crew={crewWithImages} />
          </Reveal>
        </div>
      </section>

      {/* BOSSES: a progress bar, then the cards */}
      <section id="bosses" className="relative isolate overflow-hidden bg-[radial-gradient(ellipse_at_100%_0%,#2c1a10,#000_60%)] py-24 sm:py-32">
        <div className="mx-auto max-w-6xl px-6">
          <Reveal>
            <SectionHead no="III" label="The trials" title="Bosses">
              Tap a boss to see how to summon it, what it drops and how we beat it.
            </SectionHead>
            <div className="mt-10">
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-display tracking-[0.25em] text-paper">
                  {defeated} of {bosses.length} defeated
                </span>
                <span className="tabular-nums text-ash/60">{Math.round((defeated / bosses.length) * 100)}%</span>
              </div>
              <div className="mt-3 flex gap-1" aria-hidden="true">
                {bosses.map((b) => (
                  <span key={b.name} title={b.name} className={`h-2 flex-1 ${b.defeated ? "bg-red-bright" : "bg-paper/10"}`} />
                ))}
              </div>
            </div>
          </Reveal>
          <Reveal delay={100}>
            <BossCards bosses={bosses.map((b) => ({ ...b, image: firstImage(`bosses/${slug(b.name)}`) }))} />
          </Reveal>
        </div>
      </section>

      {/* GALLERY: full-width carousel */}
      <section id="media" className="bg-[#0c0805] py-24 sm:py-32">
        <div className="mx-auto max-w-6xl px-6">
          <Reveal>
            <SectionHead no="IV" label="The gallery" title="Moments">
              {screenshots.length > 0 ? `${screenshots.length} pictures from the crew.` : "Pictures from the world."}
            </SectionHead>
          </Reveal>
        </div>
        <Reveal className="mt-14" delay={100}>
          <ScreenshotGallery layout="carousel" shots={(screenshots.length > 0 ? screenshots : artwork).slice(0, 12)} />
        </Reveal>
        <div className="mt-10 text-center">
          <Link href="/gallery" className="btn-ghost">
            {screenshots.length > 12 ? `See all ${screenshots.length} pictures` : "Open the gallery"}
          </Link>
        </div>
      </section>

      {/* RULES + CONNECT */}
      <section className="relative isolate overflow-hidden py-24 sm:py-32">
        {communityImage && (
          <Image src={communityImage} alt="" fill sizes="100vw" className="-z-10 object-cover opacity-25" />
        )}
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#000,rgba(0,0,0,0.6)_30%,#000)]" />
        <div className="mx-auto max-w-6xl px-6">
          <Reveal>
            <SectionHead no="V" label="The code and the gate" title="Rules & Connect">
              Follow the code, then walk through the gate.
            </SectionHead>
          </Reveal>
          <div className="mt-16 grid items-start gap-10 lg:grid-cols-2 lg:gap-12">
            <Reveal>
              <div
                id="rules"
                className="relative bg-[#e9dcbd] p-7 text-[#2a1d10] shadow-[0_24px_60px_rgba(0,0,0,0.6)] sm:p-10"
                style={{ backgroundImage: "radial-gradient(ellipse at 50% 0%, #f3e8cc, #dccba5 90%)" }}
              >
                <span className="pointer-events-none absolute inset-2 border border-[#8a6a2e]/50" aria-hidden="true" />
                <p className="text-center font-display text-xs tracking-[0.4em] text-[#8a5a14]">Code of the crew</p>
                <h3 className="h-rune mt-3 text-center text-4xl !text-[#2a1d10] sm:text-5xl">House rules</h3>
                <ol className="mt-8 space-y-5">
                  {rules.map((r, i) => (
                    <li key={r} className="flex gap-5">
                      <span className="font-display text-3xl leading-none text-blood">{["ᚠ", "ᚢ", "ᚦ", "ᚨ", "ᚱ", "ᚲ"][i] ?? i + 1}</span>
                      <span className="font-serif text-xl leading-snug">{r}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </Reveal>

            <Reveal delay={150}>
              <div id="connect" className="panel p-7 shadow-[0_0_60px_rgba(var(--accent-rgb),0.16)] sm:p-10 lg:sticky lg:top-28">
                <p className="text-center font-display text-xs tracking-[0.4em] text-red-bright">How to connect</p>
                <h3 className="h-rune mt-3 text-center text-4xl sm:text-5xl">Join the crew</h3>
                <ol className="mt-8 space-y-4">
                  {steps.map((s, i) => (
                    <li key={s} className="flex items-start gap-4">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center bg-red font-display text-sm text-[#1a1005]">
                        {i + 1}
                      </span>
                      <span className="pt-0.5 font-serif text-xl leading-snug text-paper/90">{s}</span>
                    </li>
                  ))}
                </ol>
                <dl className="mt-8 space-y-3">
                  {[
                    ["World", site.world, false],
                    ["Address", site.address, true],
                    ["Password", site.password, false],
                  ].map(([label, value, copy]) => (
                    <div key={label as string} className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-black/30 px-5 py-3 ring-1 ring-red/25">
                      <dt className="w-24 shrink-0 font-display text-sm tracking-[0.2em] text-red-bright/80">{label as string}</dt>
                      <dd className="min-w-0 flex-1 break-all text-paper">{value as string}</dd>
                      {copy ? <CopyButton value={value as string} /> : null}
                    </div>
                  ))}
                </dl>
                <p className="mt-4 text-center text-xs text-ash/60">Crew only. Keep these details private.</p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </main>
  );
}
