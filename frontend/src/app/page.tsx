import Link from "next/link";

const badges = ["VHS", "S-VHS", "HI8", "MINIDV", "BETAMAX", "VIDEO8"];

function TriangleIcon() {
  return (
    <div className="relative w-0 h-0 border-y-16 border-y-transparent border-l-26 border-l-foreground drop-shadow-[2px_0_0_var(--color-accent)] filter-[drop-shadow(2px_0_0_var(--color-accent))_drop-shadow(-2px_0_0_var(--color-accent-secondary))]" />
  );
}

function ReelsIcon() {
  return (
    <div className="flex gap-2">
      {[0, 1].map((i) => (
        <span
          key={i}
          className="relative w-6 h-6 rounded-full border-2 border-foreground before:content-[''] before:absolute before:inset-1.5 before:bg-foreground before:rounded-full"
        />
      ))}
    </div>
  );
}

function WaveIcon() {
  const heights = [14, 34, 22, 28];
  return (
    <div className="flex items-end gap-1 h-8.5">
      {heights.map((h, i) => (
        <span
          key={i}
          className="w-1.25 bg-accent"
          style={{ height: `${h}px` }}
        />
      ))}
    </div>
  );
}

const steps = [
  {
    icon: <TriangleIcon />,
    title: "Upload anything",
    text: "Drop in photos and video from any drive. Nothing leaves your control — no forced cloud, no size games.",
    offset: "md:mt-0",
  },
  {
    icon: <ReelsIcon />,
    title: "Sorted into tapes",
    text: "Every album becomes a labeled cassette — cover, genre, date — sitting on a shelf you actually want to browse.",
    offset: "md:mt-[70px]",
  },
  {
    icon: <WaveIcon />,
    title: "Play it back",
    text: "A timeline that scrubs like a tape counter, and a viewer framed like the television you grew up with.",
    offset: "md:mt-[140px]",
  },
];

export default function Home() {
  return (
    <div>
      <div className="w-full h-2.5 bg-linear-to-r from-accent-quaternary via-accent-tertiary to-accent" />

      <nav className="w-full flex flex-col md:flex-row items-center justify-center md:justify-between gap-3 md:gap-0 px-4 md:px-8 py-3 md:py-0 md:h-14 bg-background-inverted">
        <ul className="flex gap-5 md:gap-8 order-2 md:order-1">
          <li>
            <Link
              href="/"
              className="text-[10px] md:text-xs tracking-wider uppercase text-foreground-inverted-muted hover:text-foreground-inverted transition-colors"
            >
              Explore
            </Link>
          </li>
          <li>
            <Link
              href="/formats"
              className="text-[10px] md:text-xs tracking-wider uppercase text-foreground-inverted-muted hover:text-foreground-inverted transition-colors"
            >
              Features
            </Link>
          </li>
        </ul>

        <div className="order-1 md:order-2 bg-background text-foreground font-display text-lg md:text-xl tracking-wide px-5 md:px-6 py-2 md:py-2.5 rounded-b-[10px]">
          VHS GALLERY
        </div>

        <ul className="flex gap-5 md:gap-8 order-3">
          <li>
            <Link
              href="/pricing"
              className="text-[10px] md:text-xs tracking-wider uppercase text-foreground-inverted-muted hover:text-foreground-inverted transition-colors"
            >
              Privacy
            </Link>
          </li>
          <li>
            <Link
              href="/about"
              className="text-[10px] md:text-xs tracking-wider uppercase text-foreground-inverted-muted hover:text-foreground-inverted transition-colors"
            >
              Sign in
            </Link>
          </li>
        </ul>
      </nav>

      <div className="w-full flex flex-wrap gap-2.5 md:gap-4 px-4 md:px-8 py-4 md:py-5 bg-linear-to-r from-accent-quaternary via-accent-tertiary to-accent">
        {badges.map((badge) => (
          <span
            key={badge}
            className="bg-background-inverted text-foreground-inverted font-display text-xs md:text-[15px] tracking-wide px-3.5 md:px-5 py-2 md:py-2.5 rounded"
          >
            {badge}
          </span>
        ))}
      </div>

      <main className="max-w-275 mx-auto px-4 md:px-8 pt-14 md:pt-22.5 pb-10">
        <p className="text-[10px] md:text-[11px] tracking-widest uppercase text-accent mb-3 md:mb-3.5">
          ▶ personal archive, reinvented
        </p>
        <h1 className="font-display text-[clamp(32px,8vw,68px)] leading-[1.02] tracking-wide max-w-190 mb-4 md:mb-5">
          Your photos deserve better than a folder.
        </h1>
        <p className="max-w-115 text-[13px] leading-[1.8] text-foreground-muted">
          VHS Gallery turns scattered files across drives and disks into a
          single shelf of tapes — organized, playable, and unmistakably yours.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-9 mt-16 md:mt-30">
          {steps.map((step) => (
            <div key={step.title} className={step.offset}>
              <div className="w-14.5 h-14.5 mb-5 md:mb-7 flex items-center">
                {step.icon}
              </div>
              <h3 className="font-display text-xl md:text-2xl tracking-wide mb-2.5 md:mb-3">
                {step.title}
              </h3>
              <p className="text-xs leading-[1.85] text-foreground-muted max-w-70">
                {step.text}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-20 md:mt-40 bg-background-inverted text-foreground-inverted p-8 md:p-16 rounded-[10px] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <p className="font-display text-2xl md:text-[34px] tracking-wide max-w-120">
            Stop losing memories in a folder called &quot;new folder (3)&quot;.
          </p>
          <button className="font-mono-vhs text-xs tracking-wider uppercase bg-accent text-foreground-inverted px-6 md:px-7 py-3.5 md:py-4 rounded hover:bg-accent-secondary hover:text-background-inverted transition-colors cursor-pointer w-full md:w-auto">
            Start recording →
          </button>
        </div>
      </main>

      <div className="w-full h-10 md:h-18 bg-linear-to-r from-accent-quaternary via-accent-tertiary to-accent" />

      <footer className="text-center py-8 md:py-9 px-4 text-[10px] tracking-widest text-foreground-subtle">
        VHS GALLERY — TAPE NEVER LIES
      </footer>
    </div>
  );
}
