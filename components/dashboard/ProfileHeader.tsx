"use client";

import { useRef } from "react";
import RibbonCard from "@/components/dashboard/RibbonCard";

// The dashboard header: avatar on the left, ribbon to its right, buttons on the
// far right. The avatar and the "Edit profile" button open a modal holding the
// editor (passed in as children), so editing happens right here.
export default function ProfileHeader({
  ribbon,
  dark,
  avatar,
  info,
  mobileInfo,
  actions,
  children,
}: {
  ribbon: string;
  dark: boolean;
  avatar: React.ReactNode;
  info: React.ReactNode; // text on the ribbon (sizes in cqw)
  mobileInfo: React.ReactNode; // same text, shown under the ribbon on phones
  actions: React.ReactNode;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const open = () => ref.current?.showModal();
  const close = () => ref.current?.close();

  return (
    <header className="flex flex-wrap items-center justify-between gap-x-10 gap-y-6">
      <div className="w-full max-w-[620px]">
        <RibbonCard ribbon={ribbon} dark={dark} avatar={avatar} onAvatarClick={open}>
          {/* On phones the ribbon text would be tiny, so it goes below instead. */}
          <div className="max-sm:hidden">{info}</div>
        </RibbonCard>
        <div className="mt-4 sm:hidden">{mobileInfo}</div>
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={open} className="btn-red btn-sm">
          Edit profile
        </button>
        {actions}
      </div>

      <dialog
        ref={ref}
        // A click on the dark backdrop (the dialog element itself) closes it.
        onClick={(e) => e.target === ref.current && close()}
        className="m-auto max-h-[92dvh] w-[min(44rem,94vw)] overflow-y-auto border border-white/15 bg-[#0e0a06] p-0 text-ash shadow-[0_30px_80px_rgba(0,0,0,0.8)] backdrop:bg-black/75"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-[#0e0a06] px-6 py-4">
          <h2 className="font-display text-2xl tracking-[0.2em] text-paper">
            Edit profile
          </h2>
          <button type="button" onClick={close} className="btn-grey btn-sm">
            Done
          </button>
        </div>
        {children}
      </dialog>
    </header>
  );
}
