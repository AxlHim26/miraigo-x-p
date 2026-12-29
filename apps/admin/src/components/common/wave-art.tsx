/** Rose wave pattern shown beside the sign-in form, same art as the MiraiGo web sign-in. */
export default function WaveArt({ className = "" }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden border-l border-[var(--app-border)] bg-[#F7E9E8] ${className}`}>
      <div className="absolute inset-0" style={{ background: "linear-gradient(135deg, #F7E9E8 0%, #FBF7F6 58%, #EFDCDA 100%)" }} />
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 960 1120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <pattern id="miraigo-squiggle" width="220" height="220" patternUnits="userSpaceOnUse">
            <path d="M-20 55 C 20 18, 74 18, 120 55 S 216 92, 252 55" fill="none" stroke="#B9A6A3"
              strokeWidth="2" strokeLinecap="round" opacity="0.5" />
            <path d="M-36 152 C 4 114, 70 116, 108 152 S 196 188, 236 152" fill="none" stroke="#B4585C"
              strokeWidth="2" strokeLinecap="round" opacity="0.34" />
            <circle cx="36" cy="190" r="3.2" fill="#E5D6D3" />
            <circle cx="188" cy="34" r="3.2" fill="#E3B5B4" />
          </pattern>
        </defs>
        <rect width="960" height="1120" fill="url(#miraigo-squiggle)" />
        <g strokeLinecap="round" fill="none">
          <path d="M70 190 C 196 90, 346 116, 470 200" stroke="#B4585C" strokeWidth="3" opacity="0.34" />
          <path d="M508 286 C 620 236, 742 238, 856 292" stroke="#B9A6A3" strokeWidth="3" opacity="0.38" />
          <path d="M146 592 C 268 514, 402 540, 526 616" stroke="#8C7672" strokeWidth="2.4" opacity="0.22" />
          <path d="M422 900 C 564 822, 710 842, 860 922" stroke="#B4585C" strokeWidth="2.8" opacity="0.29" />
        </g>
      </svg>
    </div>
  );
}
