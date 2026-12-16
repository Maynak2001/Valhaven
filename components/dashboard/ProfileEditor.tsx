"use client";

import Image from "next/image";
import { useState } from "react";
import { removeBasePhoto, removePhoto, setRibbon, uploadBasePhoto, uploadPhoto } from "@/app/actions";
import DiscordPhotoButton from "@/components/dashboard/DiscordPhotoButton";
import Badge from "@/components/dashboard/Badge";
import PhotoUploader from "@/components/dashboard/PhotoUploader";
import ProfileForm from "@/components/dashboard/ProfileForm";
import RibbonCard from "@/components/dashboard/RibbonCard";
import { RIBBONS, getRibbon } from "@/lib/ribbons";

const TABS = [
  { id: "details", label: "Details" },
  { id: "photo", label: "Photo" },
  { id: "base", label: "Base" },
  { id: "ribbon", label: "Ribbon" },
] as const;
type Tab = (typeof TABS)[number]["id"];

// Content of the edit popup: a live preview of the ribbon on top (it follows
// the name, role and colour while you edit), and three tabs underneath.
export default function ProfileEditor({
  name: initialName,
  role: initialRole,
  note,
  biome,
  playstyle,
  hours,
  baseName,
  basePhotoUrl,
  isAdmin,
  ribbon: savedRibbon,
  photoUrl,
  discordPhoto,
}: {
  name: string;
  role: string;
  note: string;
  biome: string;
  playstyle: string;
  hours: number | null;
  baseName: string;
  basePhotoUrl: string | null;
  isAdmin: boolean;
  ribbon: string;
  photoUrl: string | null;
  discordPhoto: boolean; // the player has a Discord profile picture
}) {
  const [tab, setTab] = useState<Tab>("details");
  const [name, setName] = useState(initialName);
  const [role, setRole] = useState(initialRole);
  const [ribbon, setLocalRibbon] = useState(savedRibbon);
  const r = getRibbon(ribbon);
  const initial = (name.trim()[0] ?? "?").toUpperCase();

  const avatar = photoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={photoUrl} alt="" className="h-full w-full object-cover" />
  ) : (
    <span
      className="font-display flex h-full w-full items-center justify-center bg-[#2a2015] text-[12cqw] text-paper"
      aria-hidden="true"
    >
      {initial}
    </span>
  );

  return (
    <div>
      {/* Live preview */}
      <div className="border-b border-white/10 bg-[radial-gradient(ellipse_at_50%_0%,#241a10,#050707_75%)] px-6 py-8">
        <p className="mb-4 text-center text-xs uppercase tracking-[0.3em] text-ash/50">
          Preview
        </p>
        <RibbonCard ribbon={r.id} dark={r.dark} avatar={avatar} className="mx-auto">
          <span className="font-display text-[max(0.45rem,1.5cqw)] tracking-[0.3em] opacity-80">
            Crew dashboard
          </span>
          <span className="font-display mt-[0.6cqw] block truncate text-[6.1cqw] leading-none tracking-[0.02em]">
            {name.trim() || initialName}
          </span>
          <span className="mt-[1.2cqw] flex items-center gap-[1.5cqw] text-[max(0.6rem,1.75cqw)]">
            <Badge tone={isAdmin ? "red" : "grey"}>{isAdmin ? "Admin" : "Member"}</Badge>
            <span className="truncate opacity-90">{role.trim() || "Crew"}</span>
          </span>
        </RibbonCard>
      </div>

      {/* Tabs */}
      <div role="tablist" className="flex border-b border-white/10 px-6">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`font-display -mb-px border-b-2 px-4 py-3 text-lg tracking-[0.2em] transition ${
              tab === t.id
                ? "border-red-bright text-paper"
                : "border-transparent text-ash/50 hover:text-paper"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-6 sm:p-8">
        {/* All panels stay mounted (just hidden) so typing is never lost. */}
        <div hidden={tab !== "details"}>
          <p className="mb-5 text-sm text-ash/60">
            This is what everyone sees in the Crew section of the site.
          </p>
          <ProfileForm
            name={initialName}
            role={initialRole}
            note={note}
            biome={biome}
            playstyle={playstyle}
            hours={hours}
            baseName={baseName}
            onLive={(v) => {
              setName(v.name);
              setRole(v.role);
            }}
          />
        </div>

        <div hidden={tab !== "photo"}>
          <p className="mb-5 text-sm text-ash/60">
            Your round picture. It also shows in the Crew section on the home page.
          </p>
          <div className="max-w-xl">
            <PhotoUploader
              what="photo"
              currentUrl={photoUrl}
              initial={initial}
              upload={uploadPhoto}
              remove={removePhoto}
              width={1280}
              height={800}
              aspect="aspect-[16/10]"
              hint="Wide frame (16 to 10). You can move and zoom it after choosing."
            />
            <DiscordPhotoButton available={discordPhoto} />
          </div>
        </div>

        <div hidden={tab !== "base"}>
          <p className="mb-5 text-sm text-ash/60">
            A picture of your base. It shows on your crew profile. Set its name on the Details tab.
          </p>
          <div className="max-w-xl">
            <PhotoUploader
              what="base"
              currentUrl={basePhotoUrl}
              initial=""
              upload={uploadBasePhoto}
              remove={removeBasePhoto}
              width={1280}
              height={720}
              aspect="aspect-video"
              hint="Wide frame (16 to 9). You can move and zoom it after choosing."
            />
          </div>
        </div>

        <div hidden={tab !== "ribbon"}>
          <p className="mb-5 text-sm text-ash/60">
            The colour of your ribbon. It saves as soon as you pick one.
          </p>
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {RIBBONS.map((x) => (
              <li key={x.id}>
                <form action={setRibbon}>
                  <input type="hidden" name="ribbon" value={x.id} />
                  <button
                    onClick={() => setLocalRibbon(x.id)}
                    aria-label={`${x.label} ribbon`}
                    aria-pressed={ribbon === x.id}
                    className={`block w-full p-1 transition ${
                      ribbon === x.id
                        ? "bg-white/10 ring-2 ring-red-bright"
                        : "ring-1 ring-white/15 hover:bg-white/5"
                    }`}
                  >
                    <Image
                      src={`/ribbons/${x.id}.webp`}
                      alt=""
                      width={280}
                      height={119}
                      className="h-auto w-full"
                    />
                    <span className="font-display mt-1 block text-center text-xs tracking-[0.2em] text-ash/80">
                      {x.label}
                    </span>
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
