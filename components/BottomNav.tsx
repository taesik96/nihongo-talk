"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { FOCUS_RING } from "@/lib/ui";

// 아래 탭 (2026-11-29 관리자 결정: 맥스AI처럼 HOME · PT · MATE · 단어장 · MY).
// 2026-11-30: 전도 탭을 더하고 단어장은 MY 안으로 (HOME · PT · 전도 · MATE · MY).
// 2026-12-01 관리자: 어디서든 바로 이동할 수 있게 모든 화면에 둔다. 레슨·대화·전도 거리의 버튼 띠는 탭 바로 위에 붙는다 (--nav-h).
// 로그인·가입·접속 코드·관리자·/lab 화면에서는 숨긴다.

const HIDDEN = ["/login", "/signup", "/unlock", "/admin", "/lab", "/welcome"];

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-7"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

const TABS: { href: string; label: string; match: (path: string) => boolean; icon: ReactNode }[] = [
  {
    href: "/",
    label: "HOME",
    match: (p) => p === "/",
    icon: (
      <Icon>
        <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />
      </Icon>
    ),
  },
  {
    href: "/pt",
    label: "PT",
    match: (p) => p.startsWith("/pt") || p.startsWith("/themes"),
    icon: (
      <Icon>
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
        <path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" />
        <path d="M9 8h7M9 12h5" />
      </Icon>
    ),
  },
  {
    href: "/trip",
    label: "전도",
    match: (p) => p.startsWith("/trip"),
    icon: (
      <Icon>
        <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
        <circle cx="12" cy="10" r="2.5" />
      </Icon>
    ),
  },
  {
    href: "/mate",
    label: "MATE",
    match: (p) => p.startsWith("/mate"),
    icon: (
      <Icon>
        <path d="M4 5h16v11H9l-5 4z" />
        <path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01" />
      </Icon>
    ),
  },
  {
    href: "/my",
    label: "MY",
    match: (p) => p.startsWith("/my") || p.startsWith("/words"),
    icon: (
      <Icon>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </Icon>
    ),
  },
];

/**
 * 모든 화면에 둔다. 주소(usePathname)를 읽는 부분은 미리 만드는 화면에서 Suspense 안에 있어야 해서,
 * 그동안은 같은 모양의 탭(켜진 탭 표시 없음)을 먼저 보여 준다 (자리가 흔들리지 않게).
 */
export default function BottomNav() {
  return (
    <Suspense fallback={<NavBar pathname={null} />}>
      <CurrentNav />
    </Suspense>
  );
}

function CurrentNav() {
  const pathname = usePathname() ?? "/";
  if (HIDDEN.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;
  return <NavBar pathname={pathname} />;
}

function NavBar({ pathname }: { pathname: string | null }) {
  return (
    <nav
      data-bottom-nav
      aria-label="아래 메뉴"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-brand-100 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgb(3_105_161/0.08)] backdrop-blur"
    >
      <ul className="mx-auto grid w-full max-w-md grid-cols-5">
        {TABS.map((tab) => {
          const active = pathname !== null && tab.match(pathname);
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                prefetch
                aria-current={active ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-sm font-semibold ${FOCUS_RING} ${
                  active ? "text-brand-700" : "text-slate-500 active:text-brand-700"
                }`}
              >
                <span
                  className={`flex h-8 w-12 items-center justify-center rounded-full transition-colors duration-200 ${
                    active ? "bg-brand-100" : ""
                  }`}
                >
                  {tab.icon}
                </span>
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
