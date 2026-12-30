const RING_COUNT = 13;

export function SpiralBinding() {
  return (
    <div
      aria-hidden="true"
      className="spiral-binding no-print pointer-events-none relative hidden sm:flex flex-col justify-between py-7 w-10 md:w-12 shrink-0 select-none z-10 -mr-5 md:-mr-6"
    >
      {Array.from({ length: RING_COUNT }).map((_, index) => (
        <div key={index} className="relative h-9 flex items-center">
          {/* Punched rectangular binding holes on the paper margin */}
          <div className="absolute right-0.5 md:right-1 flex flex-col gap-1.5">
            <span className="block w-2.5 h-2 rounded-[1.5px] bg-[#CFCAC0] shadow-[inset_0_1px_2px_rgba(44,42,39,0.45)]" />
            <span className="block w-2.5 h-2 rounded-[1.5px] bg-[#CFCAC0] shadow-[inset_0_1px_2px_rgba(44,42,39,0.45)]" />
          </div>

          {/* Twin-wire metallic black spiral coil SVG */}
          <svg
            viewBox="0 0 56 32"
            className="relative w-12 md:w-14 h-8 overflow-visible drop-shadow-[0_2px_2px_rgba(0,0,0,0.28)]"
          >
            {/* Upper wire loop */}
            <path
              d="M 4 11 C 4 4, 46 4, 48 11 C 49 14, 45 14, 45 11 C 44 7, 10 7, 9 11"
              fill="none"
              stroke="#1C1B1A"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <path
              d="M 9 7.8 C 19 5.5, 34 5.5, 43 7.8"
              fill="none"
              stroke="#5A5752"
              strokeWidth="0.9"
              strokeLinecap="round"
            />

            {/* Lower wire loop */}
            <path
              d="M 4 22 C 4 15, 46 15, 48 22 C 49 25, 45 25, 45 22 C 44 18, 10 18, 9 22"
              fill="none"
              stroke="#1C1B1A"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <path
              d="M 9 18.8 C 19 16.5, 34 16.5, 43 18.8"
              fill="none"
              stroke="#5A5752"
              strokeWidth="0.9"
              strokeLinecap="round"
            />

            {/* Spine shadow connectors */}
            <path
              d="M 4 11 L 4 22"
              stroke="#151413"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
        </div>
      ))}
    </div>
  );
}
