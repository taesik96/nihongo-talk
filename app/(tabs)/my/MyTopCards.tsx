"use client";

import Link from "next/link";
import { CARD_LINK, FOCUS_RING, PRESS } from "@/lib/ui";
import { useIsAdmin } from "@/lib/use-is-admin";
import { useWords } from "@/lib/wordbook";

/**
 * MY 맨 위 (2026-12-26 관리자: "단어장도 눈에 잘 들어오게 위에", "초대코드 보내는게 안 보여").
 * 단어장은 금빛 큰 카드로 맨 위에, 관리자에게만 [초대 링크 보내기 · 관리자 화면] 카드를 그 아래에 둔다.
 */
export default function MyTopCards() {
  const words = useWords();
  const isAdmin = useIsAdmin();
  const learning = words.filter((w) => w.status !== "known").length;
  return (
    <>
      <Link
        href="/words"
        prefetch
        className={`mt-6 flex min-h-28 w-full items-center gap-4 rounded-3xl bg-gold-100 px-5 py-5 shadow-card ring-2 ring-gold-300 ${PRESS} active:bg-gold-200 ${FOCUS_RING}`}
      >
        <span aria-hidden="true" className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white text-3xl text-gold-500">
          ★
        </span>
        <span className="flex flex-col">
          <span className="text-2xl font-bold text-gold-800">단어장</span>
          <span className="mt-1 text-base text-gold-800">
            {words.length > 0 ? `담은 말 ${words.length}개 · 외우는 중 ${learning}개` : "★로 담은 말을 모아 보고 외워요"}
          </span>
        </span>
      </Link>
      {isAdmin && (
        <Link href="/admin#invite" className={`mt-4 ${CARD_LINK} ring-2 ring-brand-200`}>
          <span className="text-xl font-bold">초대 링크 보내기 · 관리자 화면</span>
          <span className="mt-1 text-base text-slate-600">가입 링크를 카톡으로 보내고, 챕터와 회원을 관리해요 (관리자에게만 보여요)</span>
        </Link>
      )}
    </>
  );
}
