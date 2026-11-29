"use client";

import { useState, type FormEvent } from "react";

/** 들어가려던 주소로 돌려보낸다. 다른 사이트 주소는 받지 않는다. */
function nextPathAfterUnlock(): string {
  const next = new URLSearchParams(window.location.search).get("next");
  if (!next) return "/";
  try {
    const url = new URL(next, window.location.origin);
    if (url.origin !== window.location.origin) return "/";
    return url.pathname + url.search + url.hash;
  } catch {
    return "/";
  }
}

export default function UnlockForm() {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      if (res.ok) {
        window.location.assign(nextPathAfterUnlock());
        return;
      }
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? "코드를 확인하지 못했어요. 다시 시도해 주세요.");
    } catch {
      setError("연결에 실패했어요. 인터넷 연결을 확인해 주세요.");
    }
    setPending(false);
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
      <label className="flex flex-col gap-2 text-base font-semibold">
        접속 코드
        <input
          type="password"
          name="code"
          autoComplete="current-password"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          className="min-h-12 rounded-xl border border-brand-200 bg-white px-4 text-base font-normal focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
        />
      </label>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-base text-red-800">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending || code.trim() === ""}
        className="min-h-12 rounded-xl bg-brand-700 px-5 text-base font-bold text-white disabled:bg-slate-400 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
      >
        {pending ? "확인하는 중…" : "들어가기"}
      </button>
    </form>
  );
}
