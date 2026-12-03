"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { Chapter, Item, Scenario } from "@/lib/content";
import type { AdminSave, DraftedCard } from "@/lib/admin-schema";
import { DRAFT_LEVELS, type TutorMeta } from "@/lib/tutor-schema";
import { BACK_LINK, CARD, FOCUS_RING, PRIMARY_BUTTON, SECONDARY_BUTTON, TEXT_INPUT } from "@/lib/ui";

// 챕터 편집 화면 (Step 6, 2026-11-30).
// 화면에서 고친 것은 [저장]을 누르기 전까지 어디에도 저장되지 않는다. AI 초안도 목록에 "AI 초안"으로 들어올 뿐이다.

type Origin = "saved" | "new" | "draft";
type CardState = {
  key: string;
  id: string;
  kind: "word" | "sentence";
  ja: string;
  reading: string;
  pron_ko: string;
  meaning_ko: string;
  source: string;
  origin: Origin;
  warnings: string[];
  filling: boolean;
};

type ScenarioState = {
  enabled: boolean;
  description_ko: string;
  learner_role: string;
  ai_role: string;
  setting: string;
  first_speaker: "ai" | "user";
  opening_item_id: string;
  reactionsEnabled: boolean;
  accept: string;
  refuse: string;
  /** 전도 거리의 설득 반응 (화면에 칸은 없고 있던 값을 그대로 저장한다) */
  persuade: string;
  goal: string;
  stepsText: string;
};

const SMALL_BASE = `inline-flex min-h-12 min-w-12 items-center justify-center rounded-xl border bg-white px-3 text-base font-semibold disabled:text-slate-400 ${FOCUS_RING}`;
const SMALL_BUTTON = `${SMALL_BASE} border-brand-200 text-brand-900 active:bg-brand-50`;
const SMALL_DANGER = `${SMALL_BASE} border-red-200 text-red-800 active:bg-red-50`;
const DANGER_BUTTON = `flex min-h-12 items-center justify-center rounded-2xl border border-red-200 bg-white px-5 text-base font-semibold text-red-800 active:bg-red-50 ${FOCUS_RING}`;
const TEXT_AREA = `${TEXT_INPUT} min-h-24 py-3`;

function today(): string {
  return new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function newCardId(chapterId: string, kind: CardState["kind"]): string {
  return `${chapterId}-${kind === "word" ? "w" : "s"}${crypto.randomUUID().replace(/-/g, "").slice(0, 8)}`;
}

function toCardState(item: Item): CardState {
  return {
    key: item.id,
    id: item.id,
    kind: item.kind,
    ja: item.ja,
    reading: item.reading,
    pron_ko: item.pron_ko,
    meaning_ko: item.meaning_ko,
    source: item.source ?? "",
    origin: "saved",
    warnings: [],
    filling: false,
  };
}

function toScenarioState(scenario: Scenario | null): ScenarioState {
  return {
    enabled: scenario !== null,
    description_ko: scenario?.description_ko ?? "",
    learner_role: scenario?.learner_role ?? "",
    ai_role: scenario?.ai_role ?? "",
    setting: scenario?.setting ?? "",
    first_speaker: scenario?.first_speaker ?? "ai",
    opening_item_id: scenario?.opening_item_id ?? "",
    reactionsEnabled: Boolean(scenario?.reactions),
    accept: scenario?.reactions?.accept ?? "",
    refuse: scenario?.reactions?.refuse ?? "",
    persuade: scenario?.reactions?.persuade ?? "",
    goal: scenario?.goal ?? "",
    stepsText: (scenario?.steps ?? []).join("\n"),
  };
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? `오류가 났어요 (${res.status}).`);
  return data;
}

function Field({ label, help, children }: { label: string; help?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-base font-semibold text-brand-900">{label}</span>
      {children}
      {help && <span className="text-base text-slate-600">{help}</span>}
    </label>
  );
}

export default function ChapterEditor(props: {
  mode: "admin" | "preview";
  isNew: boolean;
  themeTitle: string;
  chapter: Chapter;
  items: Item[];
  scenario: Scenario | null;
}) {
  const { mode, themeTitle } = props;
  const router = useRouter();
  const [isNew, setIsNew] = useState(props.isNew);
  const [chapter, setChapter] = useState(props.chapter);
  const [cards, setCards] = useState<CardState[]>(() => props.items.map(toCardState));
  const [scenario, setScenario] = useState<ScenarioState>(() => toScenarioState(props.scenario));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  // 순서만 보기 (2026-12-04 관리자: 발표 문장 순서를 한눈에 보고 고치려고). 카드 한 장을 한 줄로 보여 준다
  const [orderOnly, setOrderOnly] = useState(false);

  // 저장하지 않고 나가려 하면 한 번 묻는다
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function touch() {
    setDirty(true);
    setMessage(null);
  }
  function updateChapter(patch: Partial<Chapter>) {
    setChapter((c) => ({ ...c, ...patch }));
    touch();
  }
  function updateCard(key: string, patch: Partial<CardState>) {
    setCards((list) => list.map((c) => (c.key === key ? { ...c, ...patch } : c)));
    touch();
  }
  function updateScenario(patch: Partial<ScenarioState>) {
    setScenario((s) => ({ ...s, ...patch }));
    touch();
  }
  function addCard(kind: CardState["kind"]) {
    const id = newCardId(chapter.id, kind);
    setCards((list) => [
      ...list,
      { key: id, id, kind, ja: "", reading: "", pron_ko: "", meaning_ko: "", source: "관리자 입력", origin: "new", warnings: [], filling: false },
    ]);
    touch();
  }
  function moveCard(key: string, step: -1 | 1) {
    setCards((list) => {
      const at = list.findIndex((c) => c.key === key);
      const to = at + step;
      if (at < 0 || to < 0 || to >= list.length) return list;
      const next = [...list];
      [next[at], next[to]] = [next[to], next[at]];
      return next;
    });
    touch();
  }
  /** 카드를 n번째(1부터)로 옮긴다 */
  function moveCardTo(key: string, position: number) {
    setCards((list) => {
      const at = list.findIndex((c) => c.key === key);
      const to = Math.max(0, Math.min(list.length - 1, Math.round(position) - 1));
      if (at < 0 || at === to) return list;
      const next = [...list];
      const [card] = next.splice(at, 1);
      next.splice(to, 0, card);
      return next;
    });
    touch();
  }
  function removeCard(card: CardState) {
    if (card.origin === "saved" && !window.confirm(`「${card.ja || "빈 카드"}」 카드를 뺄까요? [저장]을 누르면 지워져요.`)) return;
    setCards((list) => list.filter((c) => c.key !== card.key));
    if (scenario.opening_item_id === card.id) setScenario((s) => ({ ...s, opening_item_id: "" }));
    touch();
  }
  function setLocked(locked: boolean) {
    const drafts = cards.filter((c) => c.origin === "draft");
    if (locked && drafts.length) {
      if (!window.confirm(`잠금 챕터에는 AI 초안을 넣지 않아요. 저장하지 않은 AI 초안 ${drafts.length}장을 빼고 잠글까요?`)) return;
      setCards((list) => list.filter((c) => c.origin !== "draft"));
    }
    updateChapter({ ai_locked: locked });
  }

  async function fillCard(card: CardState) {
    if (!card.ja.trim()) {
      updateCard(card.key, { warnings: ["일본어를 먼저 적어 주세요."] });
      return;
    }
    updateCard(card.key, { filling: true });
    try {
      const data = await postJson<{ reading: string; pron_ko: string; meaning_ko: string; warnings: string[] }>("/api/admin/fill", {
        ja: card.ja,
        with_meaning: !card.meaning_ko.trim(),
        chapter_title: chapter.title,
      });
      updateCard(card.key, {
        reading: data.reading,
        pron_ko: data.pron_ko,
        meaning_ko: card.meaning_ko.trim() || data.meaning_ko,
        warnings: data.warnings,
        filling: false,
      });
    } catch (error) {
      updateCard(card.key, { filling: false, warnings: [error instanceof Error ? error.message : "채우지 못했어요."] });
    }
  }

  const sentenceCards = useMemo(() => cards.filter((c) => c.kind === "sentence" && c.ja.trim()), [cards]);

  async function save() {
    setMessage(null);
    const empty = cards.find((c) => !c.ja.trim() || !c.reading.trim() || !c.pron_ko.trim() || !c.meaning_ko.trim());
    if (!chapter.title.trim()) return setMessage({ kind: "error", text: "챕터 제목을 적어 주세요." });
    if (empty) return setMessage({ kind: "error", text: `빈칸이 있는 카드가 있어요: 「${empty.ja || "빈 카드"}」` });
    const steps = scenario.stepsText.split("\n").map((s) => s.trim()).filter(Boolean);
    if (scenario.enabled) {
      if (!scenario.description_ko.trim() || !scenario.learner_role.trim() || !scenario.ai_role.trim() || !scenario.setting.trim()) {
        return setMessage({ kind: "error", text: "상황극의 설명, 내 역할, 상대 역할, AI에게 보내는 상황을 적어 주세요." });
      }
      if (scenario.first_speaker === "user" && !scenario.opening_item_id) {
        return setMessage({ kind: "error", text: "내가 먼저 말하면 첫 문장 카드를 골라 주세요." });
      }
      if (scenario.reactionsEnabled && (!scenario.accept.trim() || !scenario.refuse.trim())) {
        return setMessage({ kind: "error", text: "상대 반응(수락·거절)을 둘 다 적어 주세요." });
      }
      if (steps.length > 8) return setMessage({ kind: "error", text: "장면 순서는 8줄까지 적어 주세요." });
    }
    const body: AdminSave = {
      chapter: { ...chapter, title: chapter.title.trim(), description: chapter.description.trim() },
      items: cards.map((c) => ({
        id: c.id,
        kind: c.kind,
        ja: c.ja.trim(),
        reading: c.reading.trim(),
        pron_ko: c.pron_ko.trim(),
        meaning_ko: c.meaning_ko.trim(),
        source: c.source.trim(),
      })),
      scenario: scenario.enabled
        ? {
            description_ko: scenario.description_ko.trim(),
            learner_role: scenario.learner_role.trim(),
            ai_role: scenario.ai_role.trim(),
            setting: scenario.setting.trim(),
            first_speaker: scenario.first_speaker,
            opening_item_id: scenario.first_speaker === "user" ? scenario.opening_item_id || null : null,
            reactions: scenario.reactionsEnabled
              ? {
                  accept: scenario.accept.trim(),
                  refuse: scenario.refuse.trim(),
                  ...(scenario.persuade.trim() ? { persuade: scenario.persuade.trim() } : {}),
                }
              : null,
            goal: scenario.goal.trim(),
            steps,
          }
        : null,
    };
    setSaving(true);
    try {
      const data = await postJson<{ warnings: Record<string, string[]> }>("/api/admin/save", body);
      setCards((list) => list.map((c) => ({ ...c, origin: "saved", warnings: data.warnings[c.id] ?? [] })));
      setDirty(false);
      const warned = Object.keys(data.warnings).length;
      setMessage({
        kind: "ok",
        text: `저장했어요. 사용자 화면에 바로 나와요.${warned ? ` 확인할 카드가 ${warned}장 있어요 (노란 글).` : ""}`,
      });
      if (isNew) {
        setIsNew(false);
        window.history.replaceState(null, "", `/admin/chapters/${chapter.id}`);
      }
    } catch (error) {
      setMessage({ kind: "error", text: error instanceof Error ? error.message : "저장하지 못했어요." });
    } finally {
      setSaving(false);
    }
  }

  async function deleteChapter() {
    if (!window.confirm(`「${chapter.title}」 챕터를 지울까요? 카드, 상황극, 사용자들의 이 챕터 진도도 함께 지워지고 되돌릴 수 없어요.`)) return;
    try {
      await postJson("/api/admin/delete-chapter", { chapter_id: chapter.id });
      setDirty(false);
      router.push("/admin");
      router.refresh();
    } catch (error) {
      setMessage({ kind: "error", text: error instanceof Error ? error.message : "지우지 못했어요." });
    }
  }

  return (
    <div className="pb-4">
      <Link href="/admin" className={BACK_LINK}>
        ← 관리자 화면
      </Link>
      <p className="text-base font-semibold text-brand-600">{themeTitle}</p>
      <h1 className="mt-1 text-3xl font-bold">{isNew ? "새 챕터" : chapter.title || "챕터"}</h1>
      {mode === "preview" && (
        <p className="mt-3 rounded-2xl bg-gold-50 px-5 py-4 text-base text-gold-800">
          <b>미리 보기 모드</b>예요. Supabase를 연결하고 관리자로 로그인해야 저장돼요. AI 초안과 읽기 채우기는 시험해 볼 수 있어요.
        </p>
      )}

      {/* 1. 챕터 정보 */}
      <section className={`${CARD} mt-6 flex flex-col gap-4 px-5 py-5`}>
        <h2 className="text-xl font-bold">챕터 정보</h2>
        <Field label="제목">
          <input value={chapter.title} maxLength={60} onChange={(e) => updateChapter({ title: e.target.value })} className={TEXT_INPUT} />
        </Field>
        <Field label="설명" help="챕터 목록에서 제목 아래에 보여요.">
          <input
            value={chapter.description}
            maxLength={200}
            onChange={(e) => updateChapter({ description: e.target.value })}
            className={TEXT_INPUT}
          />
        </Field>
        <Field label="순서" help="작은 숫자가 먼저 나와요.">
          <input
            type="number"
            min={0}
            max={9999}
            value={chapter.sort_order}
            onChange={(e) => updateChapter({ sort_order: Math.max(0, Math.min(9999, Number(e.target.value) || 0)) })}
            className={`${TEXT_INPUT} w-32`}
          />
        </Field>
        <label className="flex min-h-12 items-start gap-3">
          <input
            type="checkbox"
            checked={chapter.ai_locked}
            onChange={(e) => setLocked(e.target.checked)}
            className="mt-1 size-6 shrink-0 accent-gold-600"
          />
          <span>
            <span className="block text-base font-semibold">잠금 챕터 (교리 문장)</span>
            <span className="block text-base text-slate-600">
              잠그면 AI가 이 챕터의 문장을 새로 만들지 않고, 대화에서도 교리는 카드 문장으로만 말해요.
            </span>
          </span>
        </label>
      </section>

      {/* 2. 카드 */}
      <section className="mt-8">
        <h2 className="text-xl font-bold">
          배우기 카드 {cards.length}장{" "}
          <span className="text-base font-normal text-slate-600">
            (단어 {cards.filter((c) => c.kind === "word").length} · 문장 {cards.filter((c) => c.kind === "sentence").length})
          </span>
        </h2>
        <p className="mt-1 text-base text-slate-600">위에서부터 이 순서로 배우기 카드와 발표 원고에 나와요. 단어를 문장보다 먼저 두세요.</p>
        <button type="button" className={`mt-3 ${SECONDARY_BUTTON}`} onClick={() => setOrderOnly((v) => !v)} aria-pressed={orderOnly}>
          {orderOnly ? "카드 내용 자세히 보기" : "순서만 보기 (한 줄씩)"}
        </button>
        {orderOnly && <OrderList cards={cards} onMove={moveCardTo} />}
        <ol className={`mt-4 flex flex-col gap-4 ${orderOnly ? "hidden" : ""}`}>
          {cards.map((card, i) => (
            <CardRow
              key={card.key}
              card={card}
              index={i}
              last={i === cards.length - 1}
              onChange={(patch) => updateCard(card.key, patch)}
              onMove={(step) => moveCard(card.key, step)}
              onRemove={() => removeCard(card)}
              onFill={() => fillCard(card)}
            />
          ))}
        </ol>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button type="button" className={SECONDARY_BUTTON} onClick={() => addCard("word")}>
            + 단어 카드
          </button>
          <button type="button" className={SECONDARY_BUTTON} onClick={() => addCard("sentence")}>
            + 문장 카드
          </button>
        </div>
      </section>

      {/* 3. AI 초안 */}
      {chapter.ai_locked ? (
        <p className="mt-8 rounded-2xl bg-gold-50 px-5 py-4 text-base text-gold-800">
          잠금 챕터라 <b>AI 초안 버튼이 없어요.</b> 문장을 직접 적고 카드의 [읽기·발음 채우기]를 눌러 주세요. 일본어 문장은 AI가 바꾸지
          않아요.
        </p>
      ) : (
        <DraftPanel
          chapter={chapter}
          existing={cards.map((c) => c.ja.trim()).filter(Boolean)}
          onDrafted={(drafted) => {
            const source = `Claude 초안 ${today()}`;
            setCards((list) => [
              ...list,
              ...drafted.map((d) => {
                const id = newCardId(chapter.id, d.kind);
                return { key: id, id, ...d, source, origin: "draft" as const, filling: false };
              }),
            ]);
            touch();
          }}
        />
      )}

      {/* 4. 상황극 */}
      <section className={`${CARD} mt-8 flex flex-col gap-4 px-5 py-5`}>
        <h2 className="text-xl font-bold">AI 대화 상황극</h2>
        <label className="flex min-h-12 items-center gap-3">
          <input
            type="checkbox"
            checked={scenario.enabled}
            onChange={(e) => updateScenario({ enabled: e.target.checked })}
            className="size-6 shrink-0 accent-brand-700"
          />
          <span className="text-base font-semibold">이 챕터에 AI 대화가 있어요</span>
        </label>
        {!scenario.enabled && (
          <p className="text-base text-slate-600">상황극이 없으면 말하기를 마친 뒤 [챕터 목록으로]만 나와요.</p>
        )}
        {scenario.enabled && (
          <>
            <Field label="상황 설명 (학습자에게 보여요)">
              <textarea
                value={scenario.description_ko}
                maxLength={300}
                onChange={(e) => updateScenario({ description_ko: e.target.value })}
                className={TEXT_AREA}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="내 역할">
                <input value={scenario.learner_role} maxLength={60} onChange={(e) => updateScenario({ learner_role: e.target.value })} className={TEXT_INPUT} />
              </Field>
              <Field label="상대(AI) 역할">
                <input value={scenario.ai_role} maxLength={60} onChange={(e) => updateScenario({ ai_role: e.target.value })} className={TEXT_INPUT} />
              </Field>
            </div>
            <Field label="AI에게 보내는 상황">
              <textarea value={scenario.setting} maxLength={300} onChange={(e) => updateScenario({ setting: e.target.value })} className={TEXT_AREA} />
            </Field>
            <Field label="누가 먼저 말하나요">
              <select
                value={scenario.first_speaker}
                onChange={(e) => updateScenario({ first_speaker: e.target.value as "ai" | "user" })}
                className={TEXT_INPUT}
              >
                <option value="ai">상대(AI)가 먼저</option>
                <option value="user">내가 먼저</option>
              </select>
            </Field>
            {scenario.first_speaker === "user" && (
              <Field label="내가 처음 할 말 (문장 카드)">
                <select
                  value={scenario.opening_item_id}
                  onChange={(e) => updateScenario({ opening_item_id: e.target.value })}
                  className={TEXT_INPUT}
                >
                  <option value="">고르세요</option>
                  {sentenceCards.map((c) => (
                    <option key={c.key} value={c.id}>
                      {c.ja}
                    </option>
                  ))}
                </select>
              </Field>
            )}
            <label className="flex min-h-12 items-center gap-3">
              <input
                type="checkbox"
                checked={scenario.reactionsEnabled}
                onChange={(e) => updateScenario({ reactionsEnabled: e.target.checked })}
                className="size-6 shrink-0 accent-brand-700"
              />
              <span className="text-base font-semibold">시작할 때 상대 반응(수락/거절)을 골라요</span>
            </label>
            {scenario.reactionsEnabled && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="수락이면 상대는">
                  <textarea value={scenario.accept} maxLength={300} onChange={(e) => updateScenario({ accept: e.target.value })} className={TEXT_AREA} />
                </Field>
                <Field label="거절이면 상대는">
                  <textarea value={scenario.refuse} maxLength={300} onChange={(e) => updateScenario({ refuse: e.target.value })} className={TEXT_AREA} />
                </Field>
              </div>
            )}
            <Field label="대화 목표" help="이 결과가 나오고 끝인사를 하면 대화가 끝나요. 비우면 끝나지 않아요.">
              <textarea value={scenario.goal} maxLength={300} onChange={(e) => updateScenario({ goal: e.target.value })} className={TEXT_AREA} />
            </Field>
            <Field label="장면 순서 (한 줄에 하나, 8줄까지)" help="대화가 흩어지지 않게 AI에게 보내요. 화면의 진행 막대도 이 줄 수예요.">
              <textarea value={scenario.stepsText} onChange={(e) => updateScenario({ stepsText: e.target.value })} className={`${TEXT_AREA} min-h-36`} />
            </Field>
            <p className="text-base text-slate-600">
              상황극 대본(docs/scripts)은 이 화면에서 고치지 않아요. 새 챕터의 대본이 필요하면 Claude에게 부탁해 주세요.
            </p>
          </>
        )}
      </section>

      {!isNew && mode === "admin" && (
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href={`/chapters/${chapter.id}/learn`} className={SECONDARY_BUTTON} target="_blank">
            사용자 화면에서 보기
          </Link>
          <button type="button" className={DANGER_BUTTON} onClick={deleteChapter}>
            이 챕터 지우기
          </button>
        </div>
      )}

      {/* 아래에 붙은 저장 띠 */}
      <div className="sticky bottom-0 -mx-4 mt-8 border-t border-brand-100 bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
        {message && (
          <p role="status" className={`mb-2 text-base font-semibold ${message.kind === "ok" ? "text-emerald-800" : "text-red-700"}`}>
            {message.text}
          </p>
        )}
        <button type="button" disabled={saving || mode === "preview" || (!dirty && !isNew)} onClick={save} className={`${PRIMARY_BUTTON} w-full`}>
          {saving ? "저장하는 중…" : mode === "preview" ? "미리 보기라 저장할 수 없어요" : dirty || isNew ? "저장" : "저장됨"}
        </button>
        {dirty && <p className="mt-1 text-center text-base text-slate-600">저장하지 않은 고친 내용이 있어요.</p>}
      </div>
    </div>
  );
}

/**
 * 순서만 보기: 카드 한 장을 한 줄로 (번호 · 일본어 · 뜻). 번호 칸에 새 자리를 적고 [옮기기]를 누르면 그 자리로 간다.
 * 순서를 바꾼 뒤 [저장]을 눌러야 앱에 반영된다.
 */
function OrderList({ cards, onMove }: { cards: CardState[]; onMove: (key: string, position: number) => void }) {
  const [targets, setTargets] = useState<Record<string, string>>({});
  return (
    <>
    <p className="mt-3 text-base text-slate-600">↑↓로 한 칸씩, 또는 번호 칸에 갈 자리를 적고 [옮기기]. 다 고친 뒤 아래 [저장]을 눌러요.</p>
    <ol className="mt-3 flex flex-col gap-2">
      {cards.map((card, i) => {
        const target = targets[card.key] ?? "";
        const go = () => {
          const n = Number(target);
          if (!Number.isFinite(n) || n < 1) return;
          onMove(card.key, n);
          setTargets((t) => ({ ...t, [card.key]: "" }));
        };
        return (
          <li key={card.key} className={`${CARD} flex flex-col gap-2 px-4 py-3`}>
            <div className="flex items-start gap-2">
              <span className="min-w-8 text-lg font-bold text-brand-800">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p lang="ja" className="text-lg font-semibold break-words">
                  {card.ja || "(빈 카드)"}
                  {card.kind === "word" && <span className="ml-2 text-base font-normal text-slate-600">단어</span>}
                </p>
                {card.meaning_ko && <p className="text-base text-slate-600">{card.meaning_ko}</p>}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className={SMALL_BUTTON}
                disabled={i === 0}
                onClick={() => onMove(card.key, i)}
                aria-label={`${i + 1}번 위로`}
              >
                ↑
              </button>
              <button
                type="button"
                className={SMALL_BUTTON}
                disabled={i === cards.length - 1}
                onClick={() => onMove(card.key, i + 2)}
                aria-label={`${i + 1}번 아래로`}
              >
                ↓
              </button>
              <input
                type="text"
                inputMode="numeric"
                maxLength={3}
                value={target}
                placeholder="번호"
                onChange={(e) => setTargets((t) => ({ ...t, [card.key]: e.target.value.replace(/\D/g, "") }))}
                onKeyDown={(e) => {
                  if (e.key === "Enter") go();
                }}
                aria-label={`${i + 1}번 카드를 몇 번으로 옮길까요`}
                className={`${TEXT_INPUT} ml-auto w-16 px-2 text-center`}
              />
              <button type="button" className={SMALL_BUTTON} disabled={!target} onClick={go}>
                옮기기
              </button>
            </div>
          </li>
        );
      })}
    </ol>
    </>
  );
}

function CardRow(props: {
  card: CardState;
  index: number;
  last: boolean;
  onChange: (patch: Partial<CardState>) => void;
  onMove: (step: -1 | 1) => void;
  onRemove: () => void;
  onFill: () => void;
}) {
  const { card, index, last, onChange, onMove, onRemove, onFill } = props;
  const badge =
    card.origin === "draft"
      ? { text: "AI 초안 · 확인해 주세요", className: "bg-violet-100 text-violet-900" }
      : card.origin === "new"
        ? { text: "새 카드", className: "bg-brand-100 text-brand-900" }
        : null;
  return (
    <li className={`${CARD} flex flex-col gap-3 px-4 py-4 ${card.origin === "draft" ? "ring-2 ring-violet-200" : ""}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-base font-bold text-slate-700">{index + 1}.</span>
        <select
          value={card.kind}
          onChange={(e) => onChange({ kind: e.target.value as CardState["kind"] })}
          aria-label="카드 종류"
          className={`${TEXT_INPUT} min-h-12 py-1`}
        >
          <option value="word">단어</option>
          <option value="sentence">문장</option>
        </select>
        {badge && <span className={`rounded-full px-2.5 py-0.5 text-base font-semibold ${badge.className}`}>{badge.text}</span>}
        <span className="ml-auto flex gap-2">
          <button type="button" className={SMALL_BUTTON} disabled={index === 0} onClick={() => onMove(-1)} aria-label="위로">
            ↑
          </button>
          <button type="button" className={SMALL_BUTTON} disabled={last} onClick={() => onMove(1)} aria-label="아래로">
            ↓
          </button>
          <button type="button" className={SMALL_DANGER} onClick={onRemove}>
            빼기
          </button>
        </span>
      </div>
      <Field label="일본어">
        <input lang="ja" value={card.ja} maxLength={200} onChange={(e) => onChange({ ja: e.target.value })} className={`${TEXT_INPUT} text-lg`} />
      </Field>
      <button type="button" className={SECONDARY_BUTTON} disabled={card.filling} onClick={onFill}>
        {card.filling ? "채우는 중…" : "읽기·발음 채우기"}
        <span className="ml-2 text-base font-normal text-slate-600">{card.meaning_ko.trim() ? "" : "(뜻도)"}</span>
      </button>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="읽기 (히라가나)">
          <input lang="ja" value={card.reading} maxLength={300} onChange={(e) => onChange({ reading: e.target.value })} className={TEXT_INPUT} />
        </Field>
        <Field label="한글 발음">
          <input value={card.pron_ko} maxLength={300} onChange={(e) => onChange({ pron_ko: e.target.value })} className={TEXT_INPUT} />
        </Field>
      </div>
      <Field label="뜻">
        <input value={card.meaning_ko} maxLength={300} onChange={(e) => onChange({ meaning_ko: e.target.value })} className={TEXT_INPUT} />
      </Field>
      <Field label="출처 (관리자 확인용)">
        <input value={card.source} maxLength={200} onChange={(e) => onChange({ source: e.target.value })} className={`${TEXT_INPUT} text-slate-700`} />
      </Field>
      {card.warnings.length > 0 && (
        <ul className="flex flex-col gap-1 rounded-xl bg-gold-50 px-4 py-3 text-base text-gold-800">
          {card.warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}
    </li>
  );
}

function DraftPanel(props: {
  chapter: Chapter;
  existing: string[];
  onDrafted: (cards: DraftedCard[]) => void;
}) {
  const { chapter, existing, onDrafted } = props;
  const [level, setLevel] = useState<(typeof DRAFT_LEVELS)[number]>("입문");
  const [words, setWords] = useState(5);
  const [sentences, setSentences] = useState(5);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ plan: string; count: number; meta: TutorMeta } | null>(null);
  const [error, setError] = useState("");

  async function run() {
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const data = await postJson<{ plan_ko: string; cards: DraftedCard[]; meta: TutorMeta }>("/api/admin/draft", {
        chapter_id: chapter.id,
        theme_id: chapter.theme_id,
        chapter_title: chapter.title.trim() || "제목 없음",
        chapter_description: chapter.description.trim(),
        ai_locked: chapter.ai_locked,
        level,
        word_count: words,
        sentence_count: sentences,
        existing: existing.slice(0, 60),
        note: note.trim(),
      });
      onDrafted(data.cards);
      setResult({ plan: data.plan_ko, count: data.cards.length, meta: data.meta });
    } catch (e) {
      setError(e instanceof Error ? e.message : "초안을 만들지 못했어요.");
    } finally {
      setBusy(false);
    }
  }

  const count = (value: number, set: (n: number) => void, label: string) => (
    <Field label={label}>
      <select value={value} onChange={(e) => set(Number(e.target.value))} className={TEXT_INPUT}>
        {Array.from({ length: 11 }, (_, n) => (
          <option key={n} value={n}>
            {n}장
          </option>
        ))}
      </select>
    </Field>
  );

  return (
    <section className={`${CARD} mt-8 flex flex-col gap-4 px-5 py-5`}>
      <h2 className="text-xl font-bold">AI로 초안 만들기</h2>
      <p className="text-base text-slate-600">
        제목과 설명을 보고 카드 초안을 만들어 위 목록 끝에 넣어요. <b>바로 저장되지 않아요.</b> 고친 뒤 [저장]을 눌러 주세요. (한 번에 약
        $0.01~0.03, 10~20초)
      </p>
      <div className="grid grid-cols-3 gap-3">
        <Field label="레벨">
          <select value={level} onChange={(e) => setLevel(e.target.value as typeof level)} className={TEXT_INPUT}>
            {DRAFT_LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </Field>
        {count(words, setWords, "단어")}
        {count(sentences, setSentences, "문장")}
      </div>
      <Field label="바라는 점 (없어도 돼요)" help="예: 40대 여성이 쓰기 쉬운 말로, 존댓말로">
        <input value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} className={TEXT_INPUT} />
      </Field>
      <button type="button" className={PRIMARY_BUTTON} disabled={busy || words + sentences === 0} onClick={run}>
        {busy ? "만드는 중… (10~20초)" : "초안 만들기"}
      </button>
      {error && (
        <p role="alert" className="text-base font-semibold text-red-700">
          {error}
        </p>
      )}
      {result && (
        <div className="rounded-xl bg-violet-50 px-4 py-3 text-base text-violet-950">
          <p>
            <b>카드 {result.count}장</b>을 목록 끝에 넣었어요 (보라색 테두리). 확인하고 고친 뒤 저장해 주세요.
          </p>
          <p className="mt-2">AI가 정한 상황: {result.plan}</p>
          <p className="mt-2 text-slate-600">
            {(result.meta.ms / 1000).toFixed(1)}초 · 비용 약 ${result.meta.estimatedCostUsd.toFixed(3)}
          </p>
        </div>
      )}
    </section>
  );
}
