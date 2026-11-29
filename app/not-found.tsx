import Link from "next/link";
import { PRIMARY_BUTTON } from "@/lib/ui";

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-10 pb-12">
      <h1 className="text-3xl font-bold">화면을 찾을 수 없어요</h1>
      <p className="mt-2 text-base text-slate-600">주소가 바뀌었거나 없는 화면이에요.</p>
      <Link href="/" className={`mt-8 ${PRIMARY_BUTTON}`}>
        처음 화면으로
      </Link>
    </main>
  );
}
