import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { PasteArt, SaveTimelineArt, SmartScreenArt, StopArt } from "@/components/dashboard/GuideArt";
import SectionTitle from "@/components/dashboard/SectionTitle";
import SteamLink from "@/components/dashboard/SteamLink";
import SyncCard from "@/components/dashboard/SyncCard";
import TimeAgo from "@/components/TimeAgo";
import { requireMember } from "@/lib/auth";
import { loadCharacters } from "@/lib/dashboard-data";
import { steamConfigured } from "@/lib/steam";

export const metadata = { title: "Connection" };

// A real picture of the dashboard (public/guide), shown with a caption.
function Shot({ src, w, h, alt, caption, crop }: { src: string; w: number; h: number; alt: string; caption: string; crop?: number }) {
  return (
    <figure>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        width={w}
        height={h}
        alt={alt}
        loading="lazy"
        decoding="async"
        className={`w-full border border-red/25 shadow-[0_14px_34px_rgba(0,0,0,0.5)] ${crop ? "object-cover object-top" : "h-auto"}`}
        style={crop ? { aspectRatio: String(crop) } : undefined}
      />
      <figcaption className="mt-2 text-center text-xs text-ash/60">{caption}</figcaption>
    </figure>
  );
}

function Step({ n, title, children, visual }: { n: number; title: string; children: ReactNode; visual?: ReactNode }) {
  return (
    <li className="relative pl-14 sm:pl-20">
      <span
        className="absolute left-0 top-0 flex h-10 w-10 items-center justify-center border border-red/60 bg-red/10 font-display text-xl text-red-bright sm:h-14 sm:w-14 sm:text-3xl"
        aria-hidden="true"
      >
        {n}
      </span>
      <h3 className="font-display text-2xl tracking-[0.12em] text-paper sm:text-3xl">{title}</h3>
      <div className="mt-2 max-w-2xl space-y-2 font-serif text-xl leading-snug text-paper/85">{children}</div>
      {visual && <div className="mt-5 max-w-3xl">{visual}</div>}
    </li>
  );
}

function Faq({ q, children }: { q: string; children: ReactNode }) {
  return (
    <details className="group border border-red/20 bg-black/25 open:bg-black/40">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-display text-lg tracking-[0.08em] text-paper marker:hidden">
        {q}
        <span className="text-red-bright transition group-open:rotate-45" aria-hidden="true">
          +
        </span>
      </summary>
      <div className="space-y-2 px-5 pb-5 text-sm leading-relaxed text-ash/80">{children}</div>
    </details>
  );
}

function StatusCard({ href, title, on, line }: { href: string; title: string; on: boolean; line: ReactNode }) {
  return (
    <a href={href} className="panel block p-5 transition hover:border-red-bright/60">
      <p className="flex items-center gap-2.5 font-display text-sm tracking-[0.25em] text-red-bright/90">
        <span className={`h-2.5 w-2.5 rounded-full ${on ? "bg-emerald-400" : "bg-ash/40"}`} aria-hidden="true" />
        {title}
      </p>
      <p className="mt-2 text-paper">{line}</p>
    </a>
  );
}

// The data is read inside a Suspense boundary so the page shell can show at once.
export default function ConnectionPage({ searchParams }: { searchParams: Promise<{ steam?: string }> }) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse bg-white/5" aria-hidden="true" />}>
      <ConnectionBody searchParams={searchParams} />
    </Suspense>
  );
}

async function ConnectionBody({ searchParams }: { searchParams: Promise<{ steam?: string }> }) {
  const user = await requireMember();
  const { steam } = await searchParams;
  const { myShown } = await loadCharacters(user);
  const steamOn = steamConfigured();
  const download = process.env.SYNC_DOWNLOAD_URL || "/downloads/valhaven-sync.exe";

  return (
    <div className="space-y-16">
      <div>
        <SectionTitle hint="Two things you can connect: the sync program on your PC, and your Steam profile.">
          Connection
        </SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2">
          <StatusCard
            href="#sync"
            title="Valhaven sync"
            on={!!myShown}
            line={
              myShown ? (
                <>
                  {myShown.name}, synced <TimeAgo ms={myShown.updated} />
                </>
              ) : (
                "Not connected yet"
              )
            }
          />
          {steamOn && (
            <StatusCard
              href="#steam"
              title="Steam"
              on={!!user.steam_id}
              line={user.steam_id ? "Connected" : "Not connected yet"}
            />
          )}
        </div>
      </div>

      <section id="sync" className="scroll-mt-28 space-y-8">
        <SectionTitle hint="A small program on your PC. It sends your skills, map and pins while Valheim is open.">
          Valhaven sync
        </SectionTitle>
        <SyncCard character={myShown?.name ?? null} lastSynced={myShown?.updated ?? null} downloadUrl={download} />

        <div id="steps" className="scroll-mt-28">
          <h3 className="font-display text-2xl tracking-[0.15em] text-paper">Set it up in 7 steps</h3>
          <p className="mt-1 text-sm text-ash/60">Takes about two minutes. You do it only once. Windows only.</p>
          <ol className="mt-8 space-y-14">
            <Step
              n={1}
              title="Download the program"
              visual={<Shot src="/guide/panel.jpg" w={1368} h={519} crop={1368 / 210} alt="The top of the sync panel with the Download button" caption="The gold button in the panel above." />}
            >
              <p>
                Press <b>Download valhaven-sync.exe</b> in the panel above. It is one file (about 90 MB), no installer. Keep it
                somewhere you will not delete, like your Documents folder.
              </p>
            </Step>

            <Step
              n={2}
              title="Get your sync code"
              visual={<Shot src="/guide/code.jpg" w={1368} h={642} alt="The panel showing a long sync code with a Copy button" caption="Press Get sync code, then Copy. The code appears once." />}
            >
              <p>
                Press <b>Get sync code</b>, then <b>Copy</b>. The code is like a password for your account&rsquo;s sync, so do not
                share it. If you lose it, just make a new one.
              </p>
            </Step>

            <Step n={3} title="Open the program" visual={<SmartScreenArt />}>
              <p>Double click <b>valhaven-sync.exe</b>.</p>
              <p>
                Windows will probably show a blue warning, because the program is new and not signed. This is normal. Press{" "}
                <b>More info</b>, then <b>Run anyway</b>. You can read exactly what it does in{" "}
                <code className="text-base text-red-bright">sync/valhaven-sync.mjs</code> in the project.
              </p>
            </Step>

            <Step n={4} title="Paste the code" visual={<PasteArt />}>
              <p>
                A black window asks for the code. Paste it (right click in the window, or Ctrl+V) and press <b>Enter</b>.
              </p>
              <p>
                When it says <b>Done</b> you can close the window. From now on it starts with Windows by itself and stays
                quiet until Valheim is open.
              </p>
            </Step>

            <Step n={5} title="Play Valheim" visual={<SaveTimelineArt />}>
              <p>
                The program reads your character when the game <b>saves it</b>: the autosave (about every 20 minutes), when you
                log out, or when you quit. So after a boss or a level up, your skills show up on the site by the next save.
              </p>
            </Step>

            <Step
              n={6}
              title="See it on the site"
              visual={
                <div className="space-y-6">
                  <Shot src="/guide/skills.jpg" w={1404} h={840} alt="The Skills page with your own card first" caption="Skills: your card comes first." />
                  <Shot src="/guide/map.jpg" w={1404} h={1470} alt="The World map page with the explored area and pins" caption="World map: where the crew has been, with pins." />
                </div>
              }
            >
              <p>
                Open <Link href="/dashboard/skills" className="text-red-bright underline underline-offset-4">Skills</Link>,{" "}
                <Link href="/dashboard/leaderboard" className="text-red-bright underline underline-offset-4">Leaderboard</Link> and{" "}
                <Link href="/dashboard/map" className="text-red-bright underline underline-offset-4">World map</Link>. They update
                on their own, no refresh needed.
              </p>
            </Step>

            <Step n={7} title="Stop it any time" visual={<StopArt />}>
              <p>
                Press <b>Disconnect</b> in the panel above. The program stops itself within a minute and your synced skills are
                removed from the site.
              </p>
              <p>
                Or open the program again and press <b>S</b>. That also removes it from Windows startup.
              </p>
            </Step>
          </ol>
        </div>

        <div>
          <h3 className="font-display text-2xl tracking-[0.15em] text-paper">Questions</h3>
          <div className="mt-5 space-y-3">
            <Faq q="What does it send?">
              <p>
                Only your character&rsquo;s name and skill levels, the part of this server&rsquo;s world you have explored, and your
                map pins. Nothing else: no files, no chat, no other worlds, nothing from your PC outside the Valheim character files.
              </p>
            </Faq>
            <Faq q="Windows or my antivirus blocks it">
              <p>
                The program is not code-signed (that costs money each year), so Windows shows the blue warning and some antivirus
                tools are careful with it. Use <b>More info, Run anyway</b>. If an antivirus deletes it, add the file to its
                allowed list, or ask an admin.
              </p>
            </Faq>
            <Faq q="Nothing shows up on the site">
              <ul className="list-disc space-y-1 pl-5">
                <li>Wait for the game to save (autosave, log out, or quit) and give it half a minute.</li>
                <li>Check the panel above: it should say Connected and show the last sync time.</li>
                <li>The program only works while <b>valheim.exe</b> is running. Open the game once after setup.</li>
                <li>Make sure you started the game with the same Windows account you ran the program from.</li>
              </ul>
            </Faq>
            <Faq q="It says the code is not valid">
              <p>
                Making a new code, or pressing Disconnect, stops the old one. The program notices and stops itself. Just get a
                new code here and run the program again to paste it.
              </p>
            </Faq>
            <Faq q="I have more than one character">
              <p>
                All of them are sent. On the <Link href="/dashboard/skills" className="text-red-bright underline underline-offset-4">Skills</Link>{" "}
                page you choose which one the crew sees.
              </p>
            </Faq>
            <Faq q="How do I update the program?">
              <p>
                When there is a new version: open the old one and press <b>S</b>, replace the file with the new download, run it
                and paste a fresh code. Your old data stays until the new one sends.
              </p>
            </Faq>
            <Faq q="Mac, Linux, Steam Deck?">
              <p>Not yet. The program is Windows only because it looks for the game in Steam&rsquo;s Windows folders.</p>
            </Faq>
          </div>
        </div>
      </section>

      <section id="steam" className="scroll-mt-28">
        <SectionTitle hint="Shows your Valheim achievements and hours played on your profile.">Steam</SectionTitle>
        {steamOn ? (
          <>
            <ol className="mb-6 max-w-2xl list-decimal space-y-1 pl-5 text-sm text-ash/75">
              <li>
                In Steam: Edit Profile, Privacy Settings, set <b>Game details</b> to <b>Public</b>.
              </li>
              <li>Press <b>Sign in through Steam</b> below and sign in on the Steam page.</li>
              <li>Steam sends you back here, connected.</li>
            </ol>
            <SteamLink linkedId={user.steam_id} result={steam} />
          </>
        ) : (
          <p className="panel p-6 text-sm text-ash/60">Steam is not set up on this site yet.</p>
        )}
      </section>
    </div>
  );
}
