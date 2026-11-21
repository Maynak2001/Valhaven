"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { FormState } from "@/app/actions";
import SubmitButton from "@/components/dashboard/SubmitButton";

type Center = { x: number; y: number };

// How big the picture is drawn: "cover" the frame, then times the zoom.
function scaleFor(bmp: ImageBitmap, W: number, H: number, zoom: number) {
  return Math.max(W / bmp.width, H / bmp.height) * zoom;
}

// Smallest zoom: the whole picture fits inside the frame (zoom out). If the
// picture already has the frame's shape this is 1.
function minZoomFor(bmp: ImageBitmap, W: number, H: number) {
  const cover = Math.max(W / bmp.width, H / bmp.height);
  const contain = Math.min(W / bmp.width, H / bmp.height);
  return Math.min(1, contain / cover);
}

// Keep the frame inside the picture. If the picture is smaller than the frame
// on an axis (zoomed out), center it on that axis instead.
function clampCenter(
  bmp: ImageBitmap,
  W: number,
  H: number,
  zoom: number,
  c: Center,
): Center {
  const s = scaleFor(bmp, W, H, zoom);
  const halfW = W / (2 * s);
  const halfH = H / (2 * s);
  return {
    x:
      2 * halfW >= bmp.width
        ? bmp.width / 2
        : Math.min(bmp.width - halfW, Math.max(halfW, c.x)),
    y:
      2 * halfH >= bmp.height
        ? bmp.height / 2
        : Math.min(bmp.height - halfH, Math.max(halfH, c.y)),
  };
}

function draw(
  ctx: CanvasRenderingContext2D,
  bmp: ImageBitmap,
  W: number,
  H: number,
  zoom: number,
  c: Center,
  outW: number,
  outH: number,
) {
  const s = scaleFor(bmp, W, H, zoom);
  const k = outW / W; // saved-picture pixels -> pixels of this canvas
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, outW, outH);
  // Where the whole picture lands; parts outside the canvas are clipped.
  ctx.drawImage(
    bmp,
    (W / 2 - c.x * s) * k,
    (H / 2 - c.y * s) * k,
    bmp.width * s * k,
    bmp.height * s * k,
  );
}

const PREVIEW_W = 640;

export default function PhotoUploader({
  currentUrl,
  initial,
  upload,
  remove,
  width,
  height,
  aspect,
  what,
  hint,
}: {
  currentUrl: string | null;
  initial: string;
  upload: (prev: FormState, fd: FormData) => Promise<FormState>;
  remove: () => Promise<void>;
  width: number; // saved size in pixels
  height: number;
  aspect: string; // tailwind aspect class, e.g. "aspect-[16/10]"
  what: string; // "photo" | "banner"
  hint: string;
}) {
  const [state, action] = useActionState(upload, null);
  const [error, setError] = useState<string | null>(null);
  const [bitmap, setBitmap] = useState<ImageBitmap | null>(null);
  const [zoom, setZoom] = useState(1);
  const [center, setCenter] = useState<Center>({ x: 0, y: 0 });
  const [inputKey, setInputKey] = useState(0);
  const [seen, setSeen] = useState(state);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ px: number; py: number; c: Center } | null>(null);
  const minZoom = bitmap ? minZoomFor(bitmap, width, height) : 1;
  const previewH = Math.round((PREVIEW_W * height) / width);

  // After a successful upload the page re-renders with the saved picture, so
  // drop the editor and reset the file input (a new key remounts it).
  if (state !== seen) {
    setSeen(state);
    if (state?.ok) {
      setBitmap(null);
      setInputKey((k) => k + 1);
    }
  }

  // Redraw the editor whenever the picture, zoom or position changes.
  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx || !bitmap) return;
    draw(ctx, bitmap, width, height, zoom, center, PREVIEW_W, previewH);
  }, [bitmap, zoom, center, width, height, previewH]);

  // Free the decoded picture when it is replaced.
  useEffect(() => () => bitmap?.close(), [bitmap]);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setError(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("That is not a picture.");
      return;
    }
    try {
      const bmp = await createImageBitmap(file);
      setZoom(1);
      setCenter(
        clampCenter(bmp, width, height, 1, { x: bmp.width / 2, y: bmp.height / 2 }),
      );
      setBitmap(bmp);
    } catch {
      setError("Could not read that picture. Try a JPG or PNG.");
    }
  }

  function onZoom(next: number) {
    if (!bitmap) return;
    setZoom(next);
    setCenter((c) => clampCenter(bitmap, width, height, next, c));
  }

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { px: e.clientX, py: e.clientY, c: center };
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drag.current || !bitmap) return;
    const rect = e.currentTarget.getBoundingClientRect();
    // screen pixels -> saved-picture pixels -> source-picture pixels
    const toSaved = width / rect.width;
    const s = scaleFor(bitmap, width, height, zoom);
    const dx = ((e.clientX - drag.current.px) * toSaved) / s;
    const dy = ((e.clientY - drag.current.py) * toSaved) / s;
    setCenter(
      clampCenter(bitmap, width, height, zoom, {
        x: drag.current.c.x - dx,
        y: drag.current.c.y - dy,
      }),
    );
  }

  // Build the final JPEG at the saved size. Synchronous on purpose: the form
  // action below must hand the file to the server action in the same tick.
  function renderBlob(): Blob | null {
    if (!bitmap) return null;
    const out = document.createElement("canvas");
    out.width = width;
    out.height = height;
    const ctx = out.getContext("2d")!;
    draw(ctx, bitmap, width, height, zoom, center, width, height);
    const b64 = out.toDataURL("image/jpeg", 0.85).split(",")[1];
    const bytes = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
    return new Blob([bytes], { type: "image/jpeg" });
  }

  return (
    <div>
      {bitmap ? (
        <div>
          <canvas
            ref={canvasRef}
            width={PREVIEW_W}
            height={previewH}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
            className="block h-auto w-full cursor-grab touch-none bg-black ring-1 ring-white/10 active:cursor-grabbing"
            aria-label={`Drag to move your ${what}`}
          />
          <label className="mt-3 flex items-center gap-3 text-xs uppercase tracking-[0.2em] text-ash/70">
            Zoom
            <span aria-hidden="true">−</span>
            <input
              type="range"
              min={minZoom}
              max={3}
              step={0.01}
              value={zoom}
              onChange={(e) => onZoom(Number(e.target.value))}
              className="h-1 flex-1 accent-red-bright"
            />
            <span aria-hidden="true">+</span>
          </label>
          <p className="mt-2 text-xs text-ash/50">
            Drag the picture to move it. Slide to the left to zoom out (empty edges turn black), to the right to zoom in.
          </p>
        </div>
      ) : (
        <div
          className={`relative ${aspect} overflow-hidden bg-gradient-to-br from-[#1b2a2f] via-[#0e1719] to-black ring-1 ring-white/10`}
        >
          {currentUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={currentUrl}
              alt={`Your ${what}`}
              className="h-full w-full object-cover"
            />
          ) : (
            <span
              className="logo-silver absolute inset-0 flex select-none items-center justify-center text-8xl"
              aria-hidden="true"
            >
              {initial || (
                <span className="font-display text-base tracking-[0.3em] text-ash/40">
                  No {what} yet
                </span>
              )}
            </span>
          )}
        </div>
      )}

      <form
        action={(fd) => {
          const blob = renderBlob();
          if (blob) fd.set("photo", blob, "photo.jpg");
          action(fd);
        }}
        className="mt-4 flex flex-wrap items-center gap-3"
      >
        <input
          key={inputKey}
          type="file"
          accept="image/*"
          onChange={onPick}
          className="sr-only"
          id={`${what}-input`}
        />
        <label htmlFor={`${what}-input`} className="btn-grey btn-sm cursor-pointer">
          {bitmap ? "Choose another" : `Choose ${what}`}
        </label>
        {bitmap && (
          <>
            <SubmitButton pendingText="Uploading...">Save {what}</SubmitButton>
            <button
              type="button"
              onClick={() => {
                setBitmap(null);
                setInputKey((k) => k + 1);
              }}
              className="text-sm text-ash/60 underline hover:text-paper"
            >
              Cancel
            </button>
          </>
        )}
      </form>

      {currentUrl && !bitmap && (
        <form action={remove} className="mt-3">
          <SubmitButton
            className="text-sm text-ash/60 underline hover:text-red-bright"
            pendingText="Removing..."
          >
            Remove my {what}
          </SubmitButton>
        </form>
      )}

      {!bitmap && <p className="mt-3 text-xs text-ash/50">{hint}</p>}
      {(error || state) && (
        <p
          role="status"
          className={`mt-2 text-sm ${
            !error && state?.ok ? "text-emerald-400" : "text-red-bright"
          }`}
        >
          {error ?? state?.message}
        </p>
      )}
    </div>
  );
}
