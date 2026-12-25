"use client";

import { useState, useSyncExternalStore } from "react";
import { isInAppBrowser } from "@/lib/speech-recognition";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/lib/ui";

const subscribeNothing = () => () => {};

type Browser = "kakao" | "android" | "ios" | null;

/** 카카오톡 같은 앱 안 브라우저인지, 어떤 휴대폰인지 (서버에서 그릴 때는 null) */
function detect(): Browser {
  if (!isInAppBrowser()) return null;
  const ua = navigator.userAgent;
  if (/KAKAOTALK/i.test(ua)) return "kakao";
  if (/Android/i.test(ua)) return "android";
  return "ios";
}

/** 지금 주소를 바깥 브라우저(크롬·사파리)로 여는 주소. 아이폰의 다른 앱 안 브라우저는 여는 방법이 없어 null */
function externalHref(kind: Browser): string | null {
  const here = window.location.href;
  if (kind === "kakao") return `kakaotalk://web/openExternal?url=${encodeURIComponent(here)}`;
  if (kind === "android") {
    const { host, pathname, search, hash } = window.location;
    // intent 주소에는 # 뒤를 실을 수 없어서, 초대 링크의 #code=…는 ?code=…로 넘긴다 (lib/invite-link.ts가 둘 다 읽는다)
    const invite = hash.startsWith("#code=") ? `${search ? "&" : "?"}${hash.slice(1)}` : "";
    return `intent://${host}${pathname}${search}${invite}#Intent;scheme=https;package=com.android.chrome;end`;
  }
  return null;
}

/**
 * 카카오톡·네이버·인스타그램 안에서 열었을 때 크롬·사파리로 다시 열게 안내한다 (2026-12-11 관리자 QA).
 * 앱 안 브라우저는 마이크가 막혀 말하기·AI 대화를 못 한다. 링크는 대부분 카톡으로 받으니 로그인 화면에서 먼저 알린다.
 */
export default function InAppBrowserNotice({ className = "" }: { className?: string }) {
  const kind = useSyncExternalStore(subscribeNothing, detect, () => null);
  const [copied, setCopied] = useState(false);
  if (!kind) return null;
  const href = externalHref(kind);

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section role="alert" className={`rounded-3xl border-2 border-gold-400 bg-gold-50 px-5 py-4 ${className}`}>
      <p className="text-lg font-bold text-gold-900">
        {kind === "kakao" ? "카카오톡 안에서 열렸어요" : "앱 안의 브라우저에서 열렸어요"}
      </p>
      <p className="mt-1 text-base text-gold-900">
        여기서는 마이크가 막혀서 말하기 연습을 할 수 없어요. {kind === "ios" ? "사파리" : "크롬"}로 열어 주세요.
      </p>
      {href ? (
        <a href={href} className={`mt-3 ${PRIMARY_BUTTON}`}>
          {kind === "kakao" ? "다른 브라우저로 열기" : "크롬으로 열기"}
        </a>
      ) : (
        <p className="mt-3 text-base text-gold-900">
          화면 오른쪽 아래(또는 위)의 <b>⋯</b> 버튼을 누르고 <b>Safari로 열기</b>를 골라 주세요.
        </p>
      )}
      <button type="button" onClick={copy} className={`mt-2 w-full ${SECONDARY_BUTTON}`}>
        {copied ? "주소를 복사했어요" : "앱 주소 복사하기"}
      </button>
      {copied && (
        <p className="mt-2 text-base text-gold-900">
          크롬(아이폰은 사파리)을 열고 주소 칸을 길게 눌러 붙여 넣어 주세요.
        </p>
      )}
    </section>
  );
}
