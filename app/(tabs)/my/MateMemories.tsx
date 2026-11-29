"use client";

import { useEffect, useState } from "react";
import { getBrowserClient, getMyUserId } from "@/lib/supabase/browser";
import { CARD, SECONDARY_BUTTON } from "@/lib/ui";

type MateName = { id: string; name_ko: string };
type Row = { mate_id: string; summary: string; updated_at: string };

/**
 * MATE 대화 기억 보기·지우기 (Step 5, 2026-11-29 관리자 결정).
 * 캐릭터마다 저장된 짧은 요약을 보여 주고, [지우기]를 누르면 DB에서 바로 지운다.
 */
export default function MateMemories({ mates }: { mates: MateName[] }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const supabase = getBrowserClient();
      const userId = await getMyUserId();
      if (!supabase || !userId) {
        if (alive) setRows([]);
        return;
      }
      const { data, error } = await supabase.from("mate_memories").select("mate_id, summary, updated_at");
      if (!alive) return;
      if (error) setFailed(true);
      setRows((data as Row[] | null) ?? []);
    })();
    return () => {
      alive = false;
    };
  }, []);

  async function remove(mateId: string, name: string) {
    if (!window.confirm(`${name}와 나눈 이야기 요약을 지울까요? 지우면 되돌릴 수 없어요.`)) return;
    const supabase = getBrowserClient();
    if (!supabase) return;
    setDeleting(mateId);
    const { error } = await supabase.from("mate_memories").delete().eq("mate_id", mateId);
    setDeleting(null);
    if (error) {
      window.alert("지우지 못했어요. 잠시 뒤 다시 해 주세요.");
      return;
    }
    setRows((current) => (current ?? []).filter((row) => row.mate_id !== mateId));
  }

  const nameOf = (id: string) => mates.find((m) => m.id === id)?.name_ko ?? id;

  return (
    <section className="mt-8">
      <h2 className="text-xl font-bold">MATE 대화 기억</h2>
      <p className="mt-1 text-base text-slate-600">
        대화가 끝나면 나눈 이야기를 짧게 요약해 저장해요. 다음 대화에서 캐릭터가 이어서 말해요. 대화 전문과 이름·연락처는
        저장하지 않아요.
      </p>
      {rows === null ? (
        <p className="mt-3 text-base text-slate-600">불러오는 중…</p>
      ) : failed ? (
        <p className="mt-3 text-base text-slate-600">기억을 불러오지 못했어요.</p>
      ) : rows.length === 0 ? (
        <p className={`mt-3 ${CARD} px-5 py-4 text-base text-slate-600`}>아직 저장된 이야기가 없어요.</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-3">
          {rows.map((row) => (
            <li key={row.mate_id} className={`${CARD} px-5 py-4`}>
              <p className="text-lg font-bold">{nameOf(row.mate_id)}</p>
              <p className="mt-2 text-base whitespace-pre-line text-slate-700">{row.summary}</p>
              <button
                type="button"
                onClick={() => void remove(row.mate_id, nameOf(row.mate_id))}
                disabled={deleting === row.mate_id}
                className={`mt-3 w-full ${SECONDARY_BUTTON}`}
              >
                {deleting === row.mate_id ? "지우는 중…" : "이 기억 지우기"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
