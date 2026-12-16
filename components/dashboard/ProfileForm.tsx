"use client";

import { useActionState } from "react";
import { updateProfile } from "@/app/actions";
import SubmitButton from "@/components/dashboard/SubmitButton";
import { BIOMES, PLAYSTYLES } from "@/lib/profile-extras";

const field =
  "mt-2 w-full border border-paper/20 bg-black/50 px-3 py-2.5 text-paper outline-none transition focus:border-red-bright";

export default function ProfileForm({
  name,
  role,
  note,
  biome,
  playstyle,
  hours,
  baseName,
  onLive,
}: {
  name: string;
  role: string;
  note: string;
  biome: string;
  playstyle: string;
  hours: number | null;
  baseName: string;
  // Called on every keystroke so the preview can follow what is being typed.
  onLive?: (v: { name: string; role: string }) => void;
}) {
  const [state, action] = useActionState(updateProfile, null);

  return (
    <form
      action={action}
      className="grid gap-5 sm:grid-cols-2"
      onInput={(e) => {
        const f = e.currentTarget;
        onLive?.({
          name: (f.elements.namedItem("display_name") as HTMLInputElement).value,
          role: (f.elements.namedItem("role_title") as HTMLInputElement).value,
        });
      }}
    >
      <label className="text-sm text-ash/80">
        Name
        <input name="display_name" defaultValue={name} maxLength={40} className={field} />
      </label>
      <label className="text-sm text-ash/80">
        Role (Builder, Smith, Hunter...)
        <input name="role_title" defaultValue={role} maxLength={30} className={field} />
      </label>
      <label className="text-sm text-ash/80 sm:col-span-2">
        A line about you
        <textarea name="note" defaultValue={note} maxLength={280} rows={4} className={field} />
        <span className="mt-1 block text-xs text-ash/50">Max 280 characters.</span>
      </label>
      <label className="text-sm text-ash/80">
        Favourite biome
        <select name="fav_biome" defaultValue={biome} className={field}>
          <option value="">Not said</option>
          {BIOMES.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm text-ash/80">
        Playstyle
        <select name="playstyle" defaultValue={playstyle} className={field}>
          <option value="">Not said</option>
          {PLAYSTYLES.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm text-ash/80">
        Name of your base
        <input name="base_name" defaultValue={baseName} maxLength={40} placeholder="Hall of the Seven Oaks" className={field} />
      </label>
      <label className="text-sm text-ash/80">
        Hours played (optional)
        <input name="hours" type="number" min={0} max={99999} defaultValue={hours ?? ""} className={field} />
        <span className="mt-1 block text-xs text-ash/50">If you linked Steam, the real number from Steam is shown instead.</span>
      </label>
      <div className="flex items-center gap-4 sm:col-span-2">
        <SubmitButton>Save profile</SubmitButton>
        {state && (
          <p
            role="status"
            className={`text-sm ${state.ok ? "text-emerald-400" : "text-red-bright"}`}
          >
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
