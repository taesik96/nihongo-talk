// 전도 여행 데모의 사람 그림 (2026-11-30, 임시). 그림체를 고르면 AI 그림으로 바꾼다. 모두 가상의 인물.

export function PersonArt({
  coat,
  hair,
  look,
  className = "h-24 w-16",
}: {
  coat: string;
  hair: string;
  look: "suit" | "grandma" | "student" | "me";
  className?: string;
}) {
  return (
    <svg viewBox="0 0 64 96" className={className} aria-hidden="true">
      {/* 다리 */}
      <path d="M26 78v14M38 78v14" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
      {/* 몸 */}
      <rect x="14" y="40" width="36" height="42" rx="14" fill={coat} />
      {look === "suit" && <path d="M32 42v22M26 42l6 8 6-8" stroke="#f8fafc" strokeWidth="3" fill="none" strokeLinejoin="round" />}
      {look === "student" && <rect x="40" y="52" width="14" height="18" rx="4" fill="#fde68a" stroke="#d97706" strokeWidth="2" />}
      {look === "grandma" && <path d="M14 60h36" stroke="#fbcfe8" strokeWidth="4" />}
      {look === "me" && <path d="M44 48q10 6 6 20" stroke="#fbbf24" strokeWidth="4" fill="none" strokeLinecap="round" />}
      {/* 머리 */}
      <circle cx="32" cy="24" r="16" fill="#fde2cf" />
      {look === "grandma" ? (
        <>
          <path d="M16 24a16 16 0 0 1 32 0q-6-8-16-8t-16 8z" fill={hair} />
          <circle cx="32" cy="6" r="6" fill={hair} />
        </>
      ) : look === "me" ? (
        <path d="M15 28a17 17 0 0 1 34 0v10q-4-14-17-16-13 2-17 16z" fill={hair} />
      ) : (
        <path d="M16 22a16 16 0 0 1 32 0q-8-6-16-6t-16 6z" fill={hair} />
      )}
      <circle cx="26" cy="26" r="2" fill="#334155" />
      <circle cx="38" cy="26" r="2" fill="#334155" />
      <path d="M28 32q4 3 8 0" stroke="#334155" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="22" cy="30" r="2.5" fill="#fda4af" opacity="0.7" />
      <circle cx="42" cy="30" r="2.5" fill="#fda4af" opacity="0.7" />
    </svg>
  );
}
