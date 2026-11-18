import type { Metadata } from "next";
import UnlockForm from "./UnlockForm";

export const metadata: Metadata = {
  title: "접속 코드 | 니혼고 토크",
};

export default function UnlockPage() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-10 pb-12">
      <h1 className="text-3xl font-bold">접속 코드</h1>
      <p className="mt-2 text-base text-stone-600">
        지금은 관리자만 쓸 수 있어요. 받은 접속 코드를 넣어 주세요.
      </p>
      <UnlockForm />
    </main>
  );
}
