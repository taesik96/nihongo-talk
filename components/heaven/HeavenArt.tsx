// 천국의 집 데모용 임시 그림 (2026-11-30). 그림체를 고르면 AI 그림으로 바꾼다.
// 장식 그림이라 화면 읽기 프로그램에는 숨긴다 (이름은 옆 글자로 읽는다).

const STROKE = { stroke: "#7c5a3a", strokeWidth: 2.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

/** 아이템 그림 (64×64) */
export function ItemArt({ id, className = "size-12" }: { id: string; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {id === "A1" && (
        <>
          <rect x="8" y="38" width="48" height="16" rx="6" fill="#d6b48a" {...STROKE} />
          {[16, 28, 40, 50].map((x, i) => (
            <g key={x}>
              <path d={`M${x} 38 v-10`} stroke="#4d7c0f" strokeWidth="3" />
              <circle cx={x} cy="25" r="6" fill={["#f9a8d4", "#fde68a", "#c4b5fd", "#fca5a5"][i]} />
              <circle cx={x} cy="25" r="2" fill="#f59e0b" />
            </g>
          ))}
        </>
      )}
      {id === "A2" && (
        <>
          <path d="M20 36h24l-4 20H24z" fill="#f4a261" {...STROKE} />
          <path d="M32 36V20" stroke="#4d7c0f" strokeWidth="3" />
          <ellipse cx="24" cy="24" rx="8" ry="5" fill="#86efac" />
          <ellipse cx="40" cy="20" rx="8" ry="5" fill="#86efac" />
          <circle cx="32" cy="14" r="6" fill="#f9a8d4" />
        </>
      )}
      {id === "A3" && (
        <>
          <rect x="8" y="24" width="48" height="8" rx="3" fill="#e9c48f" {...STROKE} />
          <rect x="8" y="34" width="48" height="8" rx="3" fill="#e9c48f" {...STROKE} />
          <path d="M14 42v12M50 42v12" {...STROKE} />
        </>
      )}
      {id === "A4" && (
        <>
          <path d="M14 22 32 10l18 12z" fill="#b45309" {...STROKE} />
          <path d="M18 22v14M46 22v14" {...STROKE} />
          <rect x="14" y="36" width="36" height="18" rx="6" fill="#cbd5e1" {...STROKE} />
          <rect x="27" y="26" width="10" height="8" rx="2" fill="#a16207" />
        </>
      )}
      {id === "A5" && (
        <>
          <path d="M32 40v16" {...STROKE} />
          <rect x="16" y="18" width="32" height="22" rx="10" fill="#7dd3fc" {...STROKE} />
          <path d="M44 22v-8h8v6h-8" fill="#f87171" />
        </>
      )}
      {id === "B4" && (
        <>
          <path d="M32 58V34" stroke="#7c5a3a" strokeWidth="5" strokeLinecap="round" />
          <circle cx="32" cy="24" r="16" fill="#fbcfe8" />
          <circle cx="20" cy="30" r="10" fill="#f9a8d4" />
          <circle cx="44" cy="30" r="10" fill="#f9a8d4" />
        </>
      )}
      {id === "B2" && (
        <>
          <ellipse cx="32" cy="50" rx="24" ry="8" fill="#bae6fd" {...STROKE} />
          <path d="M28 48V30h8v18" fill="#e2e8f0" {...STROKE} />
          <path d="M32 28c-8-10-14-6-16 2M32 28c8-10 14-6 16 2" fill="none" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      {id === "B11" && (
        <>
          {["#f87171", "#fbbf24", "#86efac", "#7dd3fc", "#c4b5fd"].map((c, i) => (
            <path key={c} d={`M${8 + i * 4} 50a${24 - i * 4} ${24 - i * 4} 0 0 1 ${48 - i * 8} 0`} fill="none" stroke={c} strokeWidth="4" />
          ))}
        </>
      )}
    </svg>
  );
}

/** 펫 그림 (자람에 따라 크기만 바뀐다) */
export function PetArt({ kind, className = "size-24" }: { kind: string; className?: string }) {
  return (
    <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
      {kind === "lamb" && (
        <>
          {[[30, 46], [42, 38], [56, 38], [66, 48], [58, 58], [40, 58]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="14" fill="#ffffff" stroke="#e2e8f0" strokeWidth="2" />
          ))}
          <path d="M38 66v12M58 66v12" stroke="#94a3b8" strokeWidth="5" strokeLinecap="round" />
          <ellipse cx="26" cy="40" rx="13" ry="12" fill="#fdf2f8" stroke="#e2e8f0" strokeWidth="2" />
          <ellipse cx="16" cy="34" rx="6" ry="3.5" fill="#fbcfe8" transform="rotate(-25 16 34)" />
          <circle cx="22" cy="39" r="2" fill="#334155" />
          <circle cx="30" cy="39" r="2" fill="#334155" />
          <path d="M23 45q3 3 6 0" stroke="#334155" strokeWidth="2" fill="none" strokeLinecap="round" />
          <circle cx="19" cy="44" r="2.5" fill="#fda4af" opacity="0.7" />
        </>
      )}
      {kind === "dove" && (
        <>
          <ellipse cx="50" cy="54" rx="26" ry="18" fill="#ffffff" stroke="#e2e8f0" strokeWidth="2" />
          <path d="M44 48q16-26 34-14q-10 14-26 18z" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="2" />
          <circle cx="28" cy="42" r="12" fill="#ffffff" stroke="#e2e8f0" strokeWidth="2" />
          <path d="M16 42l-7 3 7 3z" fill="#fbbf24" />
          <circle cx="25" cy="40" r="2" fill="#334155" />
          <path d="M40 72v8M52 72v8" stroke="#fb923c" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      {kind === "rabbit" && (
        <>
          <ellipse cx="38" cy="18" rx="6" ry="16" fill="#e0e7ff" stroke="#c7d2fe" strokeWidth="2" />
          <ellipse cx="56" cy="18" rx="6" ry="16" fill="#e0e7ff" stroke="#c7d2fe" strokeWidth="2" />
          <ellipse cx="48" cy="64" rx="22" ry="20" fill="#eef2ff" stroke="#c7d2fe" strokeWidth="2" />
          <circle cx="47" cy="42" r="16" fill="#eef2ff" stroke="#c7d2fe" strokeWidth="2" />
          <circle cx="41" cy="40" r="2" fill="#334155" />
          <circle cx="53" cy="40" r="2" fill="#334155" />
          <path d="M44 47q3 3 6 0" stroke="#334155" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M70 30l2 5 5 1-4 3 1 5-4-3-5 3 1-5-4-3 5-1z" fill="#fbbf24" />
        </>
      )}
    </svg>
  );
}

/** 포인트 동전 */
export function CoinIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#fbbf24" stroke="#d97706" strokeWidth="2" />
      <path d="M12 6l1.6 3.6L17 10l-2.7 2.4.8 3.6L12 14.3 8.9 16l.8-3.6L7 10l3.4-.4z" fill="#fffbeb" />
    </svg>
  );
}
