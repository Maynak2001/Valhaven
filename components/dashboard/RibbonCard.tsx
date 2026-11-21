import Image from "next/image";

// The ribbon with the round avatar over its left end. Used by the dashboard
// header and by the live preview inside the edit popup, so both look the same.
// The wooden pole is cropped away (left 8.5% of the picture). Sizes are in
// % / cqw so everything scales together.
export default function RibbonCard({
  ribbon,
  dark,
  avatar,
  onAvatarClick,
  children,
  className = "",
}: {
  ribbon: string; // id from lib/ribbons.ts
  dark: boolean; // light cloth, so the text must be dark
  avatar: React.ReactNode;
  onAvatarClick?: () => void; // when given, the avatar is a button
  children: React.ReactNode; // text shown on the ribbon
  className?: string;
}) {
  const ringClass =
    "group absolute left-0 top-1/2 aspect-square w-[30.5%] -translate-y-1/2 overflow-hidden rounded-full border-[max(3px,1.1cqw)] border-white";
  const ringStyle = {
    boxShadow: "0 0 0 max(2px,0.55cqw) #8fae3f, 0 10px 24px rgba(0,0,0,0.6)",
  };

  return (
    <div
      className={`@container relative aspect-[620/247] w-full max-w-[620px] ${className}`}
    >
      <div className="absolute right-0 top-0 h-full w-[86%] overflow-hidden drop-shadow-[0_14px_22px_rgba(0,0,0,0.55)]">
        <Image
          src={`/ribbons/${ribbon}.webp`}
          alt=""
          width={1400}
          height={594}
          priority
          sizes="(min-width: 640px) 575px, 100vw"
          className="absolute -left-[9.3%] top-0 h-full w-[109.3%] max-w-none"
        />
      </div>

      {onAvatarClick ? (
        <button
          type="button"
          onClick={onAvatarClick}
          aria-label="Edit profile"
          className={ringClass}
          style={ringStyle}
        >
          {avatar}
          <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-[max(0.6rem,1.8cqw)] uppercase tracking-[0.25em] text-paper opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
            Edit
          </span>
        </button>
      ) : (
        <div className={ringClass} style={ringStyle}>
          {avatar}
        </div>
      )}

      <div
        className="absolute bottom-[27%] left-[50%] right-[20%] top-[27%] flex flex-col justify-center"
        style={{
          color: dark ? "#1b1409" : "#f3f3f0",
          textShadow: dark
            ? "0 1px 0 rgba(255,255,255,0.35)"
            : "0 2px 6px rgba(0,0,0,0.7)",
        }}
      >
        {children}
      </div>
    </div>
  );
}
