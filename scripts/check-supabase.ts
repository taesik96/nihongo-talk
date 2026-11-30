// Supabase 설정 확인 (Step 5, Step 7). 관리자가 docs/SUPABASE-SETUP.md를 마친 뒤 실행한다.
// 실행 (PowerShell, 가입 코드는 이 창에서만 쓰고 저장하지 않는다):
//   $env:CHECK_INVITE_CODE = "지금 가입 코드"; node scripts/check-supabase.ts
//
// 확인하는 것
//   1. 값 두 개(.env.local)가 들어 있는지 (값 자체는 화면에 찍지 않는다)
//   2. 콘텐츠 표 네 개를 로그인 없이 읽을 수 있고, 줄 수가 샘플 데이터와 같은지
//   3. 로그인 없이는 내 기록 표를 읽거나 쓸 수 없는지 (RLS)
//   4. (Step 7) 004_members.sql: 익명 가입·틀린 가입 코드는 막히고, 맞는 코드로 시험 회원 A·B가 가입되는지
//      회원 A가 자기 진도·단어·하루 기록·대화 기억을 쓰고 읽을 수 있는지
//   5. 다른 회원 B는 A의 기록을 읽기·고치기·지우기·A 이름으로 넣기를 못 하고, A의 회원 줄도 못 보는지
//   6. (Step 6·7) 회원은 관리자가 아니고, 콘텐츠를 고치거나 스스로 관리자가 되거나 가입 코드를 바꾸지 못하는지
//   7. 시험으로 넣은 A의 기록을 지운다
// 시험 회원 2명(아이디 check로 시작)이 Authentication → Users와 관리자 화면 회원 목록에 남는다.
// 대시보드 Authentication → Users에서 지우면 된다 (회원 줄도 함께 지워진다).
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { loginEmail } from "../lib/login-id.ts";
import { CHAPTERS, ITEMS, SCENARIOS, THEMES } from "../lib/sample-data.ts";

try {
  process.loadEnvFile(".env.local");
} catch {
  // .env.local이 없으면 아래에서 값이 없다고 알린다.
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

let failed = 0;
function check(ok: boolean, label: string, detail = "") {
  if (!ok) failed++;
  console.log(`${ok ? "통과" : "실패"}  ${label}${detail ? ` (${detail})` : ""}`);
}

if (!url.startsWith("https://") || !key) {
  console.log("실패  .env.local에 NEXT_PUBLIC_SUPABASE_URL과 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY가 없어요.");
  process.exit(1);
}
check(true, "값 두 개가 있어요", key.startsWith("sb_publishable_") ? "publishable key" : "키 모양을 확인해 주세요");
if (key.startsWith("sb_secret_")) {
  console.log("멈춤  비밀 키(sb_secret_)가 들어 있어요. Publishable key로 바꿔 주세요.");
  process.exit(1);
}

const newClient = (): SupabaseClient =>
  createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

/* ---------- 2. 콘텐츠 표 ---------- */
const anon = newClient();
for (const [table, expected] of [
  ["themes", THEMES.length],
  ["chapters", CHAPTERS.length],
  ["items", ITEMS.length],
  ["scenarios", SCENARIOS.length],
] as const) {
  // 관리자 화면(Step 6)에서 챕터를 더하거나 지우면 샘플과 줄 수가 달라진다. 비어 있지 않으면 통과.
  const { count, error } = await anon.from(table).select("*", { count: "exact", head: true });
  check(!error && (count ?? 0) > 0, `콘텐츠 표 ${table} 읽기`, error ? error.message : `${count}줄 / 처음 샘플 ${expected}줄`);
}

/* ---------- 3. 로그인 없이 내 기록 표 ---------- */
for (const table of ["progress", "words", "daily_activity", "mate_memories"]) {
  const { data, error } = await anon.from(table).select("*").limit(1);
  check(Boolean(error) || (data ?? []).length === 0, `로그인 없이 ${table} 읽기 막힘`);
}
{
  const { error } = await anon.from("progress").insert({ chapter_id: CHAPTERS[0].id });
  check(Boolean(error), "로그인 없이 progress 쓰기 막힘");
}

/* ---------- 4. 가입 (004_members.sql)과 회원 A ---------- */
const inviteCode = process.env.CHECK_INVITE_CODE?.trim() ?? "";
if (!inviteCode) {
  console.log('멈춤  가입 코드가 필요해요. PowerShell에서 $env:CHECK_INVITE_CODE = "지금 가입 코드" 를 먼저 실행한 뒤 다시 해 주세요.');
  process.exit(1);
}
{
  const { data, error } = await newClient().auth.signInAnonymously();
  check(Boolean(error) || !data.user, "익명 가입 막힘", error ? "" : "Allow anonymous sign-ins를 꺼 주세요");
}
const testId = () => `check${Math.floor(Math.random() * 1e8)}`;
const password = `Pw-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
{
  const { data, error } = await newClient().auth.signUp({
    email: loginEmail(testId()),
    password,
    options: { data: { invite_code: "틀린-코드-xyz", nickname: "시험" } },
  });
  check(Boolean(error) && !data.user, "틀린 가입 코드로 가입 막힘", error ? "" : "004_members.sql을 실행했나요?");
}
async function signUpMember(nickname: string): Promise<{ client: SupabaseClient; id: string | undefined }> {
  const client = newClient();
  const { data, error } = await client.auth.signUp({
    email: loginEmail(testId()),
    password,
    options: { data: { invite_code: inviteCode, nickname } },
  });
  const id = data.session ? data.user?.id : undefined;
  check(Boolean(id), `시험 회원 ${nickname} 가입하고 바로 로그인`, error?.message ?? (data.user && !data.session ? "Confirm email을 꺼 주세요" : ""));
  return { client, id };
}
const { client: a, id: userA } = await signUpMember("시험A");
if (!userA) {
  console.log("가입이 안 되면 가입 코드, 004_members.sql 실행, Confirm email 끄기를 확인해 주세요 (docs/SUPABASE-SETUP.md).");
  process.exit(1);
}
{
  const { data } = await a.from("members").select("nickname").eq("user_id", userA).maybeSingle();
  check(data?.nickname === "시험A", "A: 회원 표에 닉네임");
}
const chapterId = CHAPTERS[0].id;
{
  const { error } = await a
    .from("progress")
    .upsert({ user_id: userA, chapter_id: chapterId, learn_index: 3, learn_done: true }, { onConflict: "user_id,chapter_id" });
  check(!error, "A: 진도 저장", error?.message ?? "");
}
let wordId = "";
{
  const { data, error } = await a.from("words").insert({ ja: "試験", ko: "시험", source: "mine" }).select("id").single();
  wordId = data?.id ?? "";
  check(!error && Boolean(wordId), "A: 단어 저장", error?.message ?? "");
}
{
  const { error } = await a.rpc("bump_activity", { p_cards: 2, p_speak: 1, p_talk: 0 });
  check(!error, "A: 하루 기록 더하기 (bump_activity)", error?.message ?? "");
}
{
  const { error } = await a
    .from("mate_memories")
    .upsert({ user_id: userA, mate_id: "mate-yuki", summary: "- 시험용 기억" }, { onConflict: "user_id,mate_id" });
  check(!error, "A: 대화 기억 저장", error?.message ?? "");
}
{
  const { data } = await a.from("progress").select("learn_index").eq("chapter_id", chapterId);
  check(data?.[0]?.learn_index === 3, "A: 자기 진도 다시 읽기");
}

/* ---------- 5. 다른 회원 B ---------- */
const { client: b, id: userB } = await signUpMember("시험B");
check(Boolean(userB) && userB !== userA, "B는 A와 다른 사람");
for (const table of ["progress", "words", "daily_activity", "mate_memories", "members"]) {
  const { data } = await b.from(table).select("user_id");
  check(!(data ?? []).some((row) => row.user_id === userA), `B는 A의 ${table}를 못 봄`);
}
{
  const { data } = await b.from("progress").update({ learn_index: 99 }).eq("user_id", userA).select();
  check((data ?? []).length === 0, "B는 A의 진도를 못 고침");
}
{
  const { data } = await b.from("words").delete().eq("id", wordId).select();
  check((data ?? []).length === 0, "B는 A의 단어를 못 지움");
}
{
  const { error } = await b.from("progress").insert({ user_id: userA, chapter_id: CHAPTERS[1].id });
  check(Boolean(error), "B는 A 이름으로 기록을 못 넣음");
}

/* ---------- 6. 관리자 권한 (003_admin.sql, Step 6) ---------- */
{
  const { data, error } = await b.rpc("is_admin");
  check(!error && data === false, "회원은 관리자가 아님", error ? `${error.message} (003_admin.sql을 실행했나요?)` : "");
}
{
  const { error } = await b.rpc("admin_save_chapter", {
    p_chapter: { id: "check-hack", theme_id: THEMES[0].id, title: "x", description: "", sort_order: 0, ai_locked: false },
    p_items: [],
    p_scenario: null,
  });
  check(Boolean(error), "회원은 챕터를 저장하지 못함");
}
{
  const { data } = await b.from("items").update({ ja: "x" }).eq("id", ITEMS[0].id).select();
  check((data ?? []).length === 0, "회원은 카드를 못 고침");
}
{
  const { error } = await b.from("admins").insert({ user_id: userB });
  check(Boolean(error), "회원은 스스로 관리자가 되지 못함");
}
{
  const { error } = await b.rpc("admin_set_invite_code", { p_code: "hacked-code" });
  check(Boolean(error), "회원은 가입 코드를 바꾸지 못함");
}
{
  const { error } = await b.rpc("admin_set_member_password", { p_user: userA, p_password: "hacked-pw" });
  check(Boolean(error), "회원은 남의 비밀번호를 바꾸지 못함");
}

/* ---------- 7. 정리 ---------- */
await a.from("progress").delete().eq("user_id", userA);
await a.from("words").delete().eq("user_id", userA);
await a.from("daily_activity").delete().eq("user_id", userA);
await a.from("mate_memories").delete().eq("user_id", userA);
{
  const { data } = await a.from("progress").select("chapter_id");
  check((data ?? []).length === 0, "시험 기록 지우기");
}
await a.auth.signOut();
await b.auth.signOut();

console.log(failed === 0 ? "\n모두 통과했어요." : `\n${failed}개가 실패했어요. 위 '실패' 줄을 Claude에게 알려 주세요.`);
process.exit(failed === 0 ? 0 : 1);
