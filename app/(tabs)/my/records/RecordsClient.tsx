"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ChapterProgressBadges from "@/components/ChapterProgressBadges";
import { chapterHomeHref } from "@/lib/pt-sections";
import { deleteTalkSession, loadRecords, type DayActivity, type Records, type SavedTalkSession } from "@/lib/records";
import { CARD, FOCUS_RING, SECONDARY_BUTTON } from "@/lib/ui";

type Group = { id: string; title: string; chapters: { id: string; title: string }[] };

/** 한국 날짜 (YYYY-MM-DD) */
const koreaDate = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
const daysAgo = (day: string, today: string) => Math.round((Date.parse(today) - Date.parse(day)) / 86400000);
const shortDate = (iso: string) => {
  const [, m, d] = koreaDate(new Date(iso)).split("-");
  return `${Number(m)}월 ${Number(d)}일`;
};

/** 말하기 일치율: 최근 4주 (이번 주가 맨 끝). 기록이 없는 주는 null */
function weeklyScore(days: DayActivity[], today: string): (number | null)[] {
  const weeks = [0, 0, 0, 0].map(() => ({ sum: 0, count: 0 }));
  for (const d of days) {
    const w = Math.floor(daysAgo(d.day, today) / 7);
    if (w < 0 || w > 3) continue;
    weeks[3 - w].sum += d.speak_score_sum;
    weeks[3 - w].count += d.speak_score_count;
  }
  return weeks.map((w) => (w.count ? Math.round(w.sum / w.count) : null));
}

/** 최근 5번과 그 전 5번의 대화를 견준다 */
function compareSessions(sessions: SavedTalkSession[], pick: (rows: SavedTalkSession[]) => number | null) {
  return { now: pick(sessions.slice(0, 5)), before: pick(sessions.slice(5, 10)) };
}
const unaidedRate = (rows: SavedTalkSession[]) => {
  const said = rows.reduce((s, r) => s + r.said, 0);
  return said ? Math.round((rows.reduce((s, r) => s + r.unaided, 0) / said) * 100) : null;
};
const avgSaid = (rows: SavedTalkSession[]) =>
  rows.length ? Math.round((rows.reduce((s, r) => s + r.said, 0) / rows.length) * 10) / 10 : null;

function Change({ now, before, unit }: { now: number | null; before: number | null; unit: string }) {
  if (now === null || before === null) return null;
  const diff = Math.round((now - before) * 10) / 10;
  if (diff === 0) return <span className="text-base text-slate-600">지난번과 같아요</span>;
  return (
    <span className={`text-base font-semibold ${diff > 0 ? "text-emerald-700" : "text-slate-600"}`}>
      지난번보다 {diff > 0 ? "+" : ""}
      {diff}
      {unit}
    </span>
  );
}

/** initial: 미리 넣은 기록 (화면 시험용). 없으면 Supabase에서 읽는다 */
export default function RecordsClient({ groups, initial }: { groups: Group[]; initial?: Records }) {
  const [records, setRecords] = useState<Records | null>(null);
  // 오늘 날짜는 화면을 연 뒤에 정한다 (미리 그릴 때 정하면 Next.js가 막는다)
  const [today, setToday] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void (initial ? Promise.resolve(initial) : loadRecords()).then((r) => {
      if (!alive) return;
      setToday(koreaDate(new Date()));
      setRecords(r);
    });
    return () => {
      alive = false;
    };
  }, [initial]);

  if (!records || !today) return <p className="mt-6 text-lg text-slate-600">기록을 불러오는 중…</p>;
  if (!records.signedIn) return <p className="mt-6 text-lg">로그인하면 기록을 볼 수 있어요.</p>;

  const weeks = weeklyScore(records.days, today);
  const thisWeek = weeks[3];
  const lastWeek = weeks[2];
  const unaided = compareSessions(records.sessions, unaidedRate);
  const turns = compareSessions(records.sessions, avgSaid);
  const empty = records.sessions.length === 0 && weeks.every((w) => w === null);

  async function remove(id: string) {
    if (!window.confirm("이 대화 기록을 지울까요? 지우면 되돌릴 수 없어요.")) return;
    if (await deleteTalkSession(id)) setRecords((r) => r && { ...r, sessions: r.sessions.filter((s) => s.id !== id) });
  }

  return (
    <>
      <section className="mt-6">
        <h2 className="text-2xl font-bold">실력 지표</h2>
        {empty && (
          <p className="mt-2 text-base text-slate-600">
            아직 기록이 없어요. 말하기를 하고 AI 대화를 [마무리]까지 하면 여기에 쌓여요.
          </p>
        )}
        <div className={`mt-3 ${CARD} px-5 py-4`}>
          <p className="text-lg font-bold">말하기 일치율</p>
          <p className="text-base text-slate-600">말하기 화면에서 판정한 점수의 주별 평균</p>
          <p className="mt-2 text-3xl font-bold text-brand-800">{thisWeek === null ? "–" : `${thisWeek}%`}</p>
          <Change now={thisWeek} before={lastWeek} unit="%p" />
          <div className="mt-3 flex items-end gap-2" aria-label="최근 4주 말하기 일치율">
            {weeks.map((w, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1">
                <div className="flex h-20 w-full items-end rounded-xl bg-brand-50">
                  <div
                    className={`w-full rounded-xl ${i === 3 ? "bg-brand-600" : "bg-brand-300"}`}
                    style={{ height: `${w ?? 0}%` }}
                  />
                </div>
                <span className="text-sm text-slate-600">{i === 3 ? "이번 주" : `${3 - i}주 전`}</span>
                <span className="text-sm font-semibold">{w === null ? "–" : `${w}%`}</span>
              </div>
            ))}
          </div>
        </div>
        <div className={`mt-3 ${CARD} px-5 py-4`}>
          <p className="text-lg font-bold">혼자 말한 비율</p>
          <p className="text-base text-slate-600">최근 대화 5번에서 힌트·한국어 없이 일본어로 직접 말한 비율</p>
          <p className="mt-2 text-3xl font-bold text-brand-800">{unaided.now === null ? "–" : `${unaided.now}%`}</p>
          <Change now={unaided.now} before={unaided.before} unit="%p" />
        </div>
        <div className={`mt-3 ${CARD} px-5 py-4`}>
          <p className="text-lg font-bold">한 대화에서 말한 수</p>
          <p className="text-base text-slate-600">최근 대화 5번에서 상대에게 말한 평균 횟수</p>
          <p className="mt-2 text-3xl font-bold text-brand-800">{turns.now === null ? "–" : `${turns.now}번`}</p>
          <Change now={turns.now} before={turns.before} unit="번" />
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-2xl font-bold">최근 대화</h2>
        {records.sessions.length === 0 ? (
          <p className="mt-2 text-base text-slate-600">AI 대화를 [마무리]까지 하면 리포트가 여기에 남아요.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {records.sessions.slice(0, 10).map((s) => (
              <li key={s.id} className={`${CARD} px-5 py-4`}>
                <details>
                  <summary className={`cursor-pointer list-none rounded-xl ${FOCUS_RING}`}>
                    <span className="block text-base text-slate-600">{shortDate(s.created_at)}</span>
                    <span className="block text-lg font-bold">
                      {s.title || s.chapter_id}
                      {s.goal_reached && <span className="ml-2 text-base font-semibold text-gold-700">목표 달성</span>}
                    </span>
                    <span className="block text-base text-slate-700">
                      말한 수 {s.said} · 혼자 {s.unaided} · 교정 {s.corrected}
                    </span>
                    <span className="mt-1 block text-base font-semibold text-brand-700">리포트 보기 ▾</span>
                  </summary>
                  {s.summary.length > 0 ? (
                    <ul className="mt-3 list-disc pl-5 text-base">
                      {s.summary.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-base text-slate-600">이 대화는 총평이 없어요.</p>
                  )}
                  {s.tip && <p className="mt-2 text-base">다음에 해 볼 것: {s.tip}</p>}
                  <button type="button" onClick={() => void remove(s.id)} className={`mt-3 ${SECONDARY_BUTTON}`}>
                    이 기록 지우기
                  </button>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-2xl font-bold">최근 교정</h2>
        {records.corrections.length === 0 ? (
          <p className="mt-2 text-base text-slate-600">대화와 발표에서 고친 문장이 여기에 보여요.</p>
        ) : (
          <>
            <ul className="mt-3 flex flex-col gap-3">
              {records.corrections.map((c) => (
                <li key={c.id} className={`${CARD} px-5 py-4`}>
                  <p className="text-sm text-slate-600">
                    {shortDate(c.created_at)} · {c.from_label}
                    {c.done_at ? " · 다시 말하기 완료" : ""}
                  </p>
                  {c.said && <p className="mt-1 text-base text-slate-600 line-through">{c.said}</p>}
                  <p lang="ja" className="mt-1 text-lg font-bold">
                    {c.ja}
                  </p>
                  {c.ko && <p className="text-base text-slate-700">{c.ko}</p>}
                </li>
              ))}
            </ul>
            <Link href="/retry" prefetch className={`mt-3 ${SECONDARY_BUTTON}`}>
              틀린 문장 다시 말하기
            </Link>
          </>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-2xl font-bold">챕터별 진도</h2>
        {groups.map((g) => (
          <div key={g.id} className="mt-4">
            <h3 className="text-lg font-bold text-brand-800">{g.title}</h3>
            <ul className="mt-2 flex flex-col gap-2">
              {g.chapters.map((c) => (
                <li key={c.id} className={`${CARD} px-5 py-3`}>
                  <Link href={chapterHomeHref(c.id)} prefetch className={`block rounded-xl text-lg font-semibold ${FOCUS_RING}`}>
                    {c.title}
                  </Link>
                  <ChapterProgressBadges chapterId={c.id} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </>
  );
}
