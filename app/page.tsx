import Link from "next/link";
import { getThemes } from "@/lib/content";
import { CARD_LINK } from "@/lib/ui";

export default async function Home() {
  const themes = await getThemes();

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-10 pb-12">
      <h1 className="text-3xl font-bold">니혼고 토크</h1>
      <p className="mt-2 text-base text-stone-600">배우고 싶은 테마를 골라 주세요.</p>

      <ul className="mt-8 flex flex-col gap-4">
        {themes.map((theme) => (
          <li key={theme.id}>
            <Link href={`/themes/${theme.id}`} prefetch className={CARD_LINK}>
              <span className="text-xl font-bold">{theme.title}</span>
              <span className="mt-1 text-base text-stone-600">{theme.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
