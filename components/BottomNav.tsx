"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { FOCUS_RING } from "@/lib/ui";

// 아래 탭 (2026-11-29 관리자 결정: 맥스AI처럼 HOME · PT · MATE · 단어장 · MY).
// 목록 화면에만 보인다. 레슨 화면(배우기·말하기·대화)은 자기 아래 버튼 띠가 있어서 탭을 숨긴다.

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
    href: "/words",
    label: "단어장",
    match: (p) => p.startsWith("/words"),
    icon: (
      <Icon>
        <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z" />
      </Icon>
    ),
  },
  {
    href: "/my",
    label: "MY",
    match: (p) => p.startsWith("/my"),
    icon: (
      <Icon>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </Icon>
    ),
  },
];

export default function BottomNav() {
  const pathname = usePathname() ?? "/";
  return (
    <nav
      aria-label="아래 메뉴"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-brand-100 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgb(3_105_161/0.08)] backdrop-blur"
    >
      <ul className="mx-auto grid w-full max-w-md grid-cols-5">
        {TABS.map((tab) => {
          const active = tab.match(pathname);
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
