"use client";

import { useState, useTransition } from "react";
import { createSyncToken, disconnectSync } from "@/app/actions";

// Lets a member get their "sync code" for the Valhaven sync program.
// The code is shown only once (the server keeps just a hash of the token).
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
    <div className="panel p-6">
      <p className="text-sm text-ash/70">
        {lastSynced ? (
          <>
            Connected. Last sync: <strong className="text-paper">{character}</strong>,{" "}
            {/* Server and browser format the time differently (locale, time zone). */}
            <time suppressHydrationWarning dateTime={new Date(lastSynced).toISOString()}>
              {new Date(lastSynced).toLocaleString()}
            </time>
            .
          </>
        ) : (
          "Not connected yet. Set it up once and your skills update by themselves."
        )}
      </p>

      <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm text-ash/70">
        <li>
          Download the program
          {downloadUrl ? (
            <>
              {": "}
              <a href={downloadUrl} className="text-red-bright underline">
                valhaven-sync
              </a>
            </>
          ) : (
            " (ask an admin for the file)"
          )}
          .
        </li>
        <li>Open it and paste the code from below when it asks.</li>
        <li>
          That is all. It starts with Windows but does nothing until Valheim is open.
        </li>
        <li>
          To stop: press <strong>Disconnect</strong> here (it stops by itself within a minute),
          or open the program again and press <strong>S</strong>.
        </li>
      </ol>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="button" onClick={make} disabled={busy} className="btn-red btn-sm">
          {busy ? "..." : code || lastSynced ? "Make a new sync code" : "Get sync code"}
        </button>
        {lastSynced !== null && (
          <button
            type="button"
            disabled={busy}
            className="btn-grey btn-sm"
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
      </div>
      {code && (
        <>
          <p className="mt-4 break-all border border-white/15 bg-black/50 p-3 font-mono text-xs text-paper">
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
