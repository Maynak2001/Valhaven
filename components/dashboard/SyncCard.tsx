"use client";

import { useState, useTransition } from "react";
import { createSyncToken, disconnectSync } from "@/app/actions";

// The working part of the Connection page: download the program, get a "sync
// code" for it, or disconnect. The code is shown only once (the server keeps
// just a hash of the token). The step by step help is on the page around it.
export default function SyncCard({
  character,
  lastSynced,
  downloadUrl,
}: {
  character: string | null;
  lastSynced: number | null;
  downloadUrl: string | null;
}) {
  const [code, setCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, start] = useTransition();

  const make = () =>
    start(async () => {
      const { token } = await createSyncToken();
      setCode(btoa(`${window.location.origin}|${token}`));
      setCopied(false);
    });

  return (
    <div id="sync-card" className="panel p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-5">
        <div className="flex min-w-0 items-start gap-4">
          <span
            className={`flex h-14 w-14 shrink-0 items-center justify-center border ${
              lastSynced ? "border-emerald-400/50 bg-emerald-400/10 text-emerald-300" : "border-red/40 bg-red/10 text-red-bright"
            }`}
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 11a8 8 0 0 0-14-4.5L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4.5L20 15M20 20v-5h-5" />
            </svg>
          </span>
          <div className="min-w-0">
          <p className="flex items-center gap-2.5 font-display text-2xl tracking-[0.12em] text-paper">
            {lastSynced ? "Connected" : "Not connected yet"}
            <span className={`h-2.5 w-2.5 rounded-full ${lastSynced ? "bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]" : "bg-ash/40"}`} aria-hidden="true" />
          </p>
          <p className="mt-2 text-sm text-ash/70">
            {lastSynced ? (
              <>
                Last sync: <strong className="text-paper">{character}</strong>,{" "}
                {/* Server and browser format the time differently (locale, time zone). */}
                <time suppressHydrationWarning dateTime={new Date(lastSynced).toISOString()}>
                  {new Date(lastSynced).toLocaleString()}
                </time>
                .
              </>
            ) : (
              "Set it up once and your skills and map update by themselves."
            )}
          </p>
          </div>
        </div>
        {downloadUrl ? (
          <a href={downloadUrl} className="btn-red inline-flex items-center gap-2">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />
            </svg>
            Download valhaven-sync.exe
          </a>
        ) : (
          <p className="text-sm text-ash/60">Ask an admin for the program file.</p>
        )}
      </div>

      <ol className="mt-6 grid gap-2 sm:grid-cols-3" aria-label="How it works">
        {[
          ["1", "Download", "the program"],
          ["2", "Get a code", "from this page"],
          ["3", "Paste it", "in the program"],
        ].map(([n, a, b]) => (
          <li key={n} className="flex items-center gap-3 border border-red/20 bg-black/25 px-4 py-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-red font-display text-lg text-[#1a1005]">{n}</span>
            <span className="text-sm leading-tight text-ash/70">
              <b className="block font-display text-base tracking-[0.1em] text-paper">{a}</b>
              {b}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-ash/60">
        Need help?{" "}
        <a href="#steps" className="text-red-bright underline underline-offset-4">
          See the step by step guide with pictures
        </a>
        .
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-red/20 pt-6">
        <button type="button" onClick={make} disabled={busy} className="btn-grey">
          {busy ? "..." : code || lastSynced ? "Make a new sync code" : "Get sync code"}
        </button>
        {code && (
          <button
            type="button"
            className="btn-grey btn-sm"
            onClick={() => {
              navigator.clipboard.writeText(code).then(() => setCopied(true));
            }}
          >
            {copied ? "Copied" : "Copy"}
          </button>
        )}
        {lastSynced !== null && (
          <button
            type="button"
            disabled={busy}
            className="btn-ghost btn-sm ml-auto"
            onClick={() => {
              if (window.confirm("Stop syncing and delete your synced skills from the site?")) {
                start(async () => {
                  await disconnectSync();
                  setCode(null);
                });
              }
            }}
          >
            Disconnect
          </button>
        )}
      </div>

      {code && (
        <>
          <p
            data-sync-code
            className="mt-4 break-all border border-white/15 bg-black/50 p-3 font-mono text-xs text-paper"
          >
            {code}
          </p>
          <p className="mt-2 text-xs text-ash/50">
            Keep it private, it is like a password. Making a new code stops the old one.
          </p>
        </>
      )}
    </div>
  );
}
