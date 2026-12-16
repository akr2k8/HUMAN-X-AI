/** Two light paths, one gold (human) and one cyan (AI), that meet and continue as one. */
export function ConvergeArcs() {
  return (
    <svg viewBox="0 0 400 160" aria-hidden="true" className="reveal w-full max-w-md">
      <defs>
        <linearGradient id="g" x1="0" x2="1">
          <stop offset="0" stopColor="#d9b25f" />
          <stop offset="1" stopColor="#4fd8e8" />
        </linearGradient>
      </defs>
      <path className="arc" d="M0 130 C120 130 150 80 200 80" fill="none" stroke="#d9b25f" strokeWidth="2" />
      <path className="arc arc2" d="M0 30 C120 30 150 80 200 80" fill="none" stroke="#4fd8e8" strokeWidth="2" />
      <path className="arc arc3" d="M200 80 L400 80" fill="none" stroke="url(#g)" strokeWidth="3" />
      <circle cx="200" cy="80" r="5" fill="#fff" className="pulse-dot" />
    </svg>
  );
}

/** Placeholder for ALLY until the founder's final character art arrives. */
export function AllyOrb() {
  return (
    <div className="reveal relative mx-auto h-56 w-56 sm:h-72 sm:w-72" aria-hidden="true">
      <div className="orb-ring absolute inset-0 rounded-full border border-cyan/50" />
      <div className="orb-ring orb-ring2 absolute inset-4 rounded-full border border-white/20" />
      <div className="absolute inset-10 rounded-full bg-gradient-to-b from-white/90 to-slate-300/60 shadow-[0_0_60px_rgba(79,216,232,.35)]" />
      <div className="absolute inset-x-[27%] inset-y-[38%] flex items-center justify-around rounded-full bg-black/90 px-3">
        <span className="eye h-2.5 w-2.5 rounded-full bg-cyan shadow-[0_0_10px_#4fd8e8]" />
        <span className="eye h-2.5 w-2.5 rounded-full bg-cyan shadow-[0_0_10px_#4fd8e8]" />
      </div>
    </div>
  );
}
