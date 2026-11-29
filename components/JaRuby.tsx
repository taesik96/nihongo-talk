import type { RubySegment } from "@/lib/ruby";

/**
 * 후리가나를 단 일본어. 모든 한자 위에 읽기를 작게 단다 (2026-11-23 관리자 원칙).
 * 후리가나가 위 줄과 겹치지 않게 줄 간격을 넓힌다.
 */
export default function JaRuby({ segments, className = "" }: { segments: RubySegment[]; className?: string }) {
  return (
    <span lang="ja" className={`leading-[1.85] break-words ${className}`}>
      {segments.map((seg, i) =>
        seg.r ? (
          // 읽기가 한자보다 길 때 한자 사이가 벌어지지 않게 (「教 会」처럼 보였다, 2026-11-29)
          <ruby key={i} className="[ruby-align:center]">
            {seg.t}
            <rp>(</rp>
            <rt className="text-[0.55em] font-normal">{seg.r}</rt>
            <rp>)</rp>
          </ruby>
        ) : (
          <span key={i}>{seg.t}</span>
        ),
      )}
    </span>
  );
}
