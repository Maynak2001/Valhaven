import Image from "next/image";
import BossCards from "@/components/BossCards";
import CopyButton from "@/components/CopyButton";
import CrewTabs from "@/components/CrewTabs";
import Divider from "@/components/Divider";
import { firstImage, firstVideo, listImages, slug } from "@/lib/assets";
import { getBosses, getCrew } from "@/lib/data";
import { rules, site, steps } from "@/lib/site";

// Centered, letter-spaced title with hairlines and small knots either side.
function CenterTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-5">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-paper/30" />
      <span className="hidden text-paper/60 sm:block" aria-hidden="true">
        ⋈
      </span>
      <h2 className="font-display text-3xl font-light tracking-[0.4em] text-paper sm:text-5xl">
        {children}
      </h2>
      <span className="hidden text-paper/60 sm:block" aria-hidden="true">
        ⋈
      </span>
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-paper/30" />
    </div>
  );
}

export default async function Home() {
  const [bosses, crew] = await Promise.all([getBosses(), getCrew()]);
  const defeated = bosses.filter((b) => b.defeated).length;

  // Optional artwork. Drop files into public/ to fill each slot.
  const heroVideo = firstVideo("images/v1");
  const heroArt = firstImage("images/hero-art"); // transparent characters PNG
  const crewBg = "/images/MistlandsArt3.jpg";
  const communityImage = firstImage("images/community");
  const screenshots = listImages("screenshots");
  const crewWithImages = crew.map((m) => ({
    ...m,
    image: m.image ?? firstImage(`crew/${slug(m.name)}`),
  }));

  return (
    <main id="top" className="flex-1 bg-black">
      {/* HERO */}
      <section className="relative isolate flex min-h-[100svh] flex-col items-center justify-center overflow-hidden">
        {heroVideo && (
          // Muted + playsInline so browsers allow autoplay. Hidden for users
          // who prefer reduced motion; the plain dark background shows.
          <video
            className="absolute inset-0 -z-10 h-full w-full object-cover motion-reduce:hidden"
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
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/45 via-black/10 to-black" />

        <div className="px-6 pt-24 text-center">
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

          <div className="mt-12 flex flex-wrap items-center justify-center gap-5">
            <a href="#connect" className="btn-red min-w-44 justify-center">
              Connect
            </a>
            <a href="#crew" className="btn-red min-w-44 justify-center">
              Crew
            </a>
            <a href="#bosses" className="btn-ghost min-w-44 justify-center">
              Boss progress
            </a>
          </div>

          {/* Info row, where the official site shows platform icons */}
          <div className="mx-auto mt-10 flex max-w-3xl items-center gap-5">
            <span className="h-px flex-1 bg-paper/30" />
            <p className="font-display text-sm tracking-[0.3em] text-paper/80">
              Private server · {crew.length} players · World: {site.world}
            </p>
            <span className="h-px flex-1 bg-paper/30" />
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
      </section>

      <Divider />

      {/* ABOUT */}
      <section id="about" className="relative isolate flex min-h-[100svh] items-start overflow-hidden pb-24 pt-52 sm:pt-64 lg:min-h-[56vw] lg:pt-[15vw]">
        <Image
          src="/images/Valheim%20Campfire.png"
          alt=""
          fill
          sizes="100vw"
          className="-z-10 object-cover object-bottom"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/50 via-black/25 to-black/50" />
        <div className="relative mx-auto w-full max-w-6xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="label justify-center after:hidden">About the server</p>
            <h2 className="h-rune mt-5 text-5xl sm:text-6xl">
              Welcome to {site.name}
            </h2>
            <p className="mt-6 text-lg leading-relaxed text-paper/80 sm:text-xl">
              {site.tagline} {crew.length} of us play here, building bases,
              sailing to new lands and taking on the bosses one at a time. It
              is a private world, so everything on this page is just for the
              crew.
            </p>
          </div>
        </div>
      </section>

      <Divider />

      {/* CREW (the "Explore" slider) */}
      <section id="crew" className="relative isolate overflow-hidden">
        {crewBg ? (
          <Image
            src={crewBg}
            alt=""
            fill
            sizes="100vw"
            className="-z-10 object-cover"
          />
        ) : (
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_30%_20%,#243b35,#0b1412_70%)]" />
        )}
        <div className="absolute inset-0 -z-10 bg-black/45" />
        <div className="mx-auto max-w-6xl px-6 py-20 sm:py-28">
          <CrewTabs crew={crewWithImages} />
        </div>
      </section>

      <Divider />

      {/* BOSSES (the "Latest news" cards) */}
      <section id="bosses" className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_0%,#1b1f20,#000_75%)]" />
        <div className="mx-auto max-w-6xl px-6 py-20 sm:py-28">
          <CenterTitle>Bosses</CenterTitle>
          <p className="mt-6 text-center text-sm uppercase tracking-[0.25em] text-ash/70">
            {defeated} of {bosses.length} defeated
          </p>

          <BossCards
            bosses={bosses.map((b) => ({ ...b, image: firstImage(`bosses/${slug(b.name)}`) }))}
          />
        </div>
      </section>

      {/* SCREENSHOTS (the "Official media" grid), only shown when you add images */}
      {screenshots.length > 0 && (
        <>
          <Divider />
          <section id="media" className="pt-20 sm:pt-28">
            <div className="mx-auto max-w-6xl px-6">
              <CenterTitle>Screenshots</CenterTitle>
            </div>
            <ul className="mt-14 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
              {screenshots.map((src) => (
                <li key={src} className="relative aspect-video overflow-hidden">
                  <Image
                    src={src}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 20vw, 50vw"
                    className="object-cover transition duration-500 hover:scale-105"
                  />
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      <Divider />

      {/* COMMUNITY: rules and connect details */}
      <section className="relative overflow-hidden py-20 sm:py-28">
        {communityImage && (
          <div
            className="absolute inset-y-0 right-0 hidden w-1/2 lg:block"
            aria-hidden="true"
          >
            <div className="relative h-full w-full [mask-image:linear-gradient(90deg,transparent,black_35%)]">
              <Image
                src={communityImage}
                alt=""
                fill
                sizes="50vw"
                className="object-cover"
              />
            </div>
          </div>
        )}
        <div className="relative mx-auto w-full max-w-6xl px-6">
          <div className="max-w-xl">
            <div id="rules">
              <p className="label">Code of the crew</p>
              <h2 className="h-rune mt-6 text-5xl sm:text-7xl">House rules</h2>
              <ol className="mt-8 space-y-4">
                {rules.map((r, i) => (
                  <li key={r} className="flex gap-4">
                    <span className="font-display tracking-[0.2em] text-red-bright">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="text-paper/85">{r}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div id="connect" className="mt-16">
              <p className="label">How to connect</p>
              <ol className="mt-6 list-decimal space-y-1 pl-5 text-paper/85">
                {steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
              <dl className="mt-6 space-y-3">
                {[
                  ["World", site.world, false],
                  ["Address", site.address, true],
                  ["Password", site.password, false],
                ].map(([label, value, copy]) => (
                  <div
                    key={label as string}
                    className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-black/70 px-5 py-3 ring-1 ring-white/10"
                  >
                    <dt className="w-24 shrink-0 font-display text-sm tracking-[0.2em] text-ash/70">
                      {label as string}
                    </dt>
                    <dd className="min-w-0 flex-1 break-all text-paper">
                      {value as string}
                    </dd>
                    {copy ? <CopyButton value={value as string} /> : null}
                  </div>
                ))}
              </dl>
              <p className="mt-4 text-xs text-ash/50">
                Crew only. Keep these details private.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
