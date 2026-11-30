// Supabase 로그인 오류를 쉬운 한국어로 (Step 7, 2026-12-01). 오류 코드: https://supabase.com/docs/guides/auth/debugging/error-codes

type AuthErrorLike = { code?: string; status?: number; message?: string } | null | undefined;

function isRateLimited(error: AuthErrorLike): boolean {
  return error?.status === 429 || Boolean(error?.code?.startsWith("over_"));
}

export function loginErrorMessage(error: AuthErrorLike): string {
  if (isRateLimited(error)) return "잠깐 너무 많이 시도했어요. 몇 분 뒤에 다시 해 주세요.";
  if (error?.code === "invalid_credentials") return "아이디나 비밀번호가 맞지 않아요. 비밀번호를 잊었으면 관리자에게 말해 주세요.";
  return "로그인하지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.";
}

export function signupErrorMessage(error: AuthErrorLike): string {
  if (isRateLimited(error)) return "잠깐 너무 많이 시도했어요. 몇 분 뒤에 다시 해 주세요.";
  if (error?.code === "user_already_exists" || error?.code === "email_exists") {
    return "이미 누가 쓰고 있는 아이디예요. 다른 아이디를 정해 주세요.";
  }
  if (error?.code === "weak_password") return "비밀번호가 너무 쉬워요. 더 길게 정해 주세요.";
  // DB 트리거(004_members.sql)가 막으면 Supabase는 "Database error saving new user"만 알려 준다.
  // 아이디·닉네임은 화면에서 먼저 확인하므로, 남는 이유는 거의 가입 코드다.
  if (error?.message?.includes("Database error")) {
    return "가입 코드가 맞지 않아요. 관리자에게 받은 가입 코드를 다시 확인해 주세요.";
  }
  if (error?.code === "signup_disabled" || error?.code === "email_provider_disabled" || error?.code === "email_address_invalid") {
    return "지금은 가입할 수 없어요. 관리자에게 알려 주세요.";
  }
  return "가입하지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.";
}

export function passwordChangeErrorMessage(error: AuthErrorLike): string {
  if (isRateLimited(error)) return "잠깐 너무 많이 시도했어요. 몇 분 뒤에 다시 해 주세요.";
  if (error?.code === "same_password") return "지금 비밀번호와 다른 비밀번호로 정해 주세요.";
  if (error?.code === "weak_password") return "비밀번호가 너무 쉬워요. 더 길게 정해 주세요.";
  if (error?.code === "session_not_found" || error?.status === 401) return "로그인이 끝났어요. 다시 로그인한 뒤 바꿔 주세요.";
  return "비밀번호를 바꾸지 못했어요. 다시 해 주세요.";
}
