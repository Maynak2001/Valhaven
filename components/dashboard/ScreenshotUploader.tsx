"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { addScreenshot } from "@/app/actions";
import { SHOT_TAGS } from "@/lib/screenshot-tags";

const MAX_SIDE = 1600;
const MAX_BYTES = 800_000; // the server accepts up to 900 KB
const MAX_FILES = 12;

// A small JPEG (about 40 KB) for the grid, so pages do not load the big pictures.
export async function makeThumb(source: Blob): Promise<Blob | null> {
  try {
    const bmp = await createImageBitmap(source);
    const scale = Math.min(1, 720 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bmp.width * scale));
    canvas.height = Math.max(1, Math.round(bmp.height * scale));
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    for (const q of [0.74, 0.6, 0.45]) {
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", q));
      if (blob && blob.size <= 140_000) return blob;
    }
  } catch {}
  return null;
}

// Shrinks any picture (phone photos are huge) to a JPEG that fits the limit.
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  let side = MAX_SIDE;
  for (let attempt = 0; attempt < 3; attempt++) {
    const scale = Math.min(1, side / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bmp.width * scale));
    canvas.height = Math.max(1, Math.round(bmp.height * scale));
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    for (const q of [0.84, 0.74, 0.64, 0.54]) {
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", q));
      if (blob && blob.size <= MAX_BYTES) return blob;
    }
    side = Math.round(side * 0.75);
  }
  throw new Error("too big");
}

type Item = { key: number; blob: Blob; url: string; caption: string };

const field =
  "w-full border border-paper/20 bg-black/50 px-3 py-2 text-paper outline-none transition placeholder:text-ash/40 focus:border-red-bright";

let nextKey = 1;

export default function ScreenshotUploader() {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [tag, setTag] = useState("");
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState<{ done: number; total: number } | null>(null);
  const [drag, setDrag] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const urls = useRef<string[]>([]);

  useEffect(() => {
    const all = urls.current;
    return () => all.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  async function add(files: FileList | File[] | null) {
    const list = [...(files ?? [])].filter((f) => f.type.startsWith("image/"));
    if (list.length === 0) return;
    setMessage(null);
    setBusy(true);
    const room = MAX_FILES - items.length;
    const made: Item[] = [];
    let failed = 0;
    for (const f of list.slice(0, Math.max(0, room))) {
      try {
        const blob = await shrink(f);
        const url = URL.createObjectURL(blob);
        urls.current.push(url);
        made.push({ key: nextKey++, blob, url, caption: "" });
      } catch {
        failed++;
      }
    }
    setItems((cur) => [...cur, ...made]);
    setBusy(false);
    if (failed) setMessage({ ok: false, text: `${failed} picture(s) could not be read. Try JPG or PNG.` });
    else if (list.length > room) setMessage({ ok: false, text: `Only ${MAX_FILES} pictures at a time.` });
  }

  async function send() {
    if (items.length === 0) {
      setMessage({ ok: false, text: "Choose a screenshot first." });
      return;
    }
    setMessage(null);
    const total = items.length;
    setSending({ done: 0, total });
    let left = [...items];
    let failText = "";
    for (let i = 0; i < total; i++) {
      const it = items[i];
      const fd = new FormData();
      fd.set("photo", new File([it.blob], "screenshot.jpg", { type: "image/jpeg" }));
      const thumb = await makeThumb(it.blob);
      if (thumb) fd.set("thumb", new File([thumb], "thumb.jpg", { type: "image/jpeg" }));
      fd.set("caption", it.caption);
      fd.set("tag", tag);
      if (i < total - 1) fd.set("quiet", "1");
      else fd.set("total", String(total));
      try {
        const r = await addScreenshot(null, fd);
        if (!r?.ok) {
          failText = r?.message ?? "Upload failed.";
          break;
        }
        left = left.filter((x) => x.key !== it.key);
        setItems(left);
        setSending({ done: i + 1, total });
      } catch {
        failText = "Upload failed. Check your connection.";
        break;
      }
    }
    setSending(null);
    if (failText) {
      setMessage({ ok: false, text: failText });
    } else {
      setMessage({ ok: true, text: total > 1 ? `${total} screenshots added.` : "Screenshot added." });
      setTag("");
    }
    router.refresh();
  }

  const uploading = sending !== null;

  return (
    <div className="panel grid gap-5 p-5 sm:p-6">
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          add(e.dataTransfer.files);
        }}
        className={`flex min-h-32 cursor-pointer flex-col items-center justify-center gap-1 border border-dashed px-4 py-6 text-center transition ${
          drag ? "border-red-bright bg-red/10" : "border-paper/25 hover:border-paper/60"
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-7 w-7 text-red-bright" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 16V5M7 9l5-5 5 5M5 20h14" />
        </svg>
        <span className="font-display text-sm tracking-[0.15em] text-paper">
          {busy ? "Getting them ready..." : "Drop pictures here or tap to choose"}
        </span>
        <span className="text-xs text-ash/60">Up to {MAX_FILES} at a time. They are shrunk for you.</span>
        <input
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          disabled={uploading}
          onChange={(e) => {
            add(e.target.files);
            e.target.value = "";
          }}
        />
      </label>

      {items.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((it) => (
            <li key={it.key} className="flex gap-3 border border-paper/10 bg-black/25 p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={it.url} alt="Preview" className="h-20 w-28 shrink-0 object-cover" />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <input
                  value={it.caption}
                  maxLength={120}
                  disabled={uploading}
                  placeholder="Caption (optional)"
                  onChange={(e) => setItems((cur) => cur.map((x) => (x.key === it.key ? { ...x, caption: e.target.value } : x)))}
                  className={field}
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => setItems((cur) => cur.filter((x) => x.key !== it.key))}
                  className="cursor-pointer self-start text-xs text-ash/60 underline underline-offset-4 hover:text-red-bright disabled:opacity-40"
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-end gap-4">
        <label className="text-sm text-ash/80">
          Album
          <select
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            disabled={uploading}
            className={`${field} mt-2 block min-w-44 cursor-pointer`}
          >
            <option value="">No album</option>
            {SHOT_TAGS.map((t) => (
              <option key={t.key} value={t.key}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={send} disabled={uploading || busy || items.length === 0} className="btn-red disabled:cursor-not-allowed disabled:opacity-50">
          {uploading
            ? `Uploading ${sending.done + 1} of ${sending.total}...`
            : items.length > 1
              ? `Add ${items.length} screenshots`
              : "Add screenshot"}
        </button>
        {message && (
          <p role="status" className={`text-sm ${message.ok ? "text-emerald-400" : "text-red-bright"}`}>
            {message.text}
          </p>
        )}
      </div>
      <p className="-mt-2 text-xs text-ash/50">Everyone on the site can see them, on the home page too. You can delete them later.</p>
    </div>
  );
}
