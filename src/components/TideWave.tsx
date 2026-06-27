type Props = {
  className?: string;
  color?: string;
};

/** Persistent slow-undulating tide line — the brand's visual thread. */
export function TideWave({ className = "", color = "var(--sand)" }: Props) {
  return (
    <div className={`pointer-events-none w-full overflow-hidden ${className}`} aria-hidden>
      <svg
        viewBox="0 0 1440 80"
        preserveAspectRatio="none"
        className="block h-[60px] w-[200%]"
        style={{
          color,
          animation: "tide-drift 22s linear infinite",
        }}
      >
        <path
          fill="currentColor"
          d="M0,40 C180,80 360,0 540,40 C720,80 900,0 1080,40 C1260,80 1440,0 1440,40 L1440,80 L0,80 Z"
        />
        <path
          fill="currentColor"
          opacity="0.55"
          d="M0,50 C200,20 400,70 600,45 C800,20 1000,70 1200,45 C1320,30 1440,55 1440,55 L1440,80 L0,80 Z"
        />
      </svg>
    </div>
  );
}
