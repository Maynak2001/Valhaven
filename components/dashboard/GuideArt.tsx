import type { ReactNode } from "react";

// Small drawings of the Windows windows the tutorial talks about, so people
// know what to look for. They are illustrations, not real screenshots.

const ring = "ring-2 ring-[#f2c35a] ring-offset-2 ring-offset-[#1f1f1f]";

function Pin({ n }: { n: number }) {
  return (
    <span className="absolute -right-3 -top-3 flex h-6 w-6 items-center justify-center rounded-full bg-[#f2c35a] font-display text-sm text-[#1a1005] shadow">
      {n}
    </span>
  );
}

// A bit of Windows 11 chrome around the content.
function WinFrame({ title, children, dark = false }: { title: string; children: ReactNode; dark?: boolean }) {
  return (
    <div className="overflow-hidden rounded-lg border border-white/15 bg-[#202020] shadow-[0_18px_40px_rgba(0,0,0,0.55)]">
      <div className="flex items-center justify-between bg-[#2b2b2b] px-3 py-1.5 text-xs text-white/80">
        <span className="truncate">{title}</span>
        <span className="flex gap-3 text-white/50" aria-hidden="true">
          <span>&minus;</span>
          <span>&#9633;</span>
          <span>&times;</span>
        </span>
      </div>
      <div className={dark ? "bg-[#0c0c0c]" : "bg-[#202020]"}>{children}</div>
    </div>
  );
}

/** The blue "Windows protected your PC" warning, before and after "More info". */
export function SmartScreenArt() {
  const card = (more: boolean) => (
    <div className="relative rounded-md bg-[#0b4a8f] p-5 text-white shadow-[0_14px_30px_rgba(0,0,0,0.5)]">
      <p className="text-lg font-semibold leading-tight">Windows protected your PC</p>
      <p className="mt-3 text-[0.8rem] leading-snug text-white/85">
        Microsoft Defender SmartScreen prevented an unrecognized app from starting. Running this app might put your PC
        at risk.
      </p>
      {more ? (
        <>
          <p className="mt-3 text-[0.8rem] text-white/85">
            App: <b>valhaven-sync.exe</b>
            <br />
            Publisher: <b>Unknown publisher</b>
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <span className={`relative rounded bg-white px-4 py-1.5 text-[0.8rem] font-medium text-[#0b4a8f] ${ring}`}>
              Run anyway
              <Pin n={2} />
            </span>
            <span className="rounded border border-white/60 px-4 py-1.5 text-[0.8rem]">Don&rsquo;t run</span>
          </div>
        </>
      ) : (
        <p className="mt-3">
          <span className={`relative inline-block rounded px-1 text-[0.85rem] underline ${ring}`}>
            More info
            <Pin n={1} />
          </span>
        </p>
      )}
    </div>
  );
  return (
    <div className="grid gap-5 sm:grid-cols-2" role="img" aria-label="The Windows SmartScreen warning: click More info, then Run anyway">
      {card(false)}
      {card(true)}
    </div>
  );
}

function Mono({ children }: { children: ReactNode }) {
  return <div className="space-y-1 p-4 font-mono text-[0.78rem] leading-relaxed text-[#cccccc]">{children}</div>;
}

/** The black window where the sync code is pasted. */
export function PasteArt() {
  return (
    <div role="img" aria-label="The program's window asking for the sync code, and the Done message after pasting it">
      <WinFrame title="valhaven-sync.exe" dark>
        <Mono>
          <p>Valhaven sync. Open your dashboard, copy the Sync code and paste it here.</p>
          <p>
            Sync code:{" "}
            <span className={`relative inline-block bg-white/10 px-1 text-[#f2c35a] ${ring}`}>
              aHR0cHM6Ly92YWxoYXZlbi52ZXJjZWwuYXBw&hellip;
              <Pin n={1} />
            </span>
          </p>
          <p className="pt-2 text-[#7ee0a0]">10:42:05 am synced Kira</p>
          <p className="text-[#7ee0a0]">  map sent (298 pins)</p>
          <p className="pt-2">Done. It starts with Windows but only works while Valheim is open.</p>
          <p>You can close this window.</p>
        </Mono>
      </WinFrame>
    </div>
  );
}

/** What it looks like when it is opened again after setup. */
export function StopArt() {
  return (
    <div role="img" aria-label="The program's window after setup, offering S to stop it">
      <WinFrame title="valhaven-sync.exe" dark>
        <Mono>
          <p>Valhaven sync is set up. It works only while Valheim is open.</p>
          <p className="pt-1">
            <span className={`relative inline-block bg-white/10 px-1.5 font-bold text-[#f2c35a] ${ring}`}>
              S
              <Pin n={1} />
            </span>
            {"     = Stop it completely (and do not start with Windows)"}
          </p>
          <p>Enter = just close this window, leave it as it is</p>
          <p className="pt-1">Your choice: _</p>
        </Mono>
      </WinFrame>
    </div>
  );
}

/** When the site hears from the game. */
export function SaveTimelineArt() {
  const box = "rounded border border-red/40 bg-black/30 px-3 py-2 text-center text-xs leading-snug text-paper";
  return (
    <div
      role="img"
      aria-label="Valheim saves the character, valhaven-sync notices within about twenty seconds, and the website updates"
      className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr_auto_1fr]"
    >
      <div className={box}>
        <b className="font-display tracking-[0.15em] text-red-bright">1. The game saves</b>
        <br />
        autosave about every 20 min, when you log out, or quit
      </div>
      <span className="text-center text-red-bright" aria-hidden="true">
        &rarr;
      </span>
      <div className={box}>
        <b className="font-display tracking-[0.15em] text-red-bright">2. valhaven-sync notices</b>
        <br />
        within about 20 seconds
      </div>
      <span className="text-center text-red-bright" aria-hidden="true">
        &rarr;
      </span>
      <div className={box}>
        <b className="font-display tracking-[0.15em] text-red-bright">3. The site updates</b>
        <br />
        skills, map and pins, no refresh needed
      </div>
    </div>
  );
}
