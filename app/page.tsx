const themes = [
  { title: "생활 일본어", description: "일상에서 바로 쓰는 회화" },
  { title: "비즈니스 일본어", description: "회사와 업무에서 쓰는 회화" },
  { title: "선교 일본어", description: "전도와 예배, 교회 생활 회화" },
];

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-10 pb-12">
      <h1 className="text-3xl font-bold">니혼고 토크</h1>
      <p className="mt-2 text-base text-stone-600">
        배우고 싶은 테마를 골라 주세요.
      </p>

      <ul className="mt-8 flex flex-col gap-4">
        {themes.map((theme) => (
          <li key={theme.title}>
            {/* Step 0: 누르면 아직 아무 동작이 없다. Step 2에서 챕터 목록으로 연결한다. */}
            <button
              type="button"
              className="flex min-h-24 w-full flex-col justify-center rounded-2xl border border-stone-200 bg-white px-5 py-4 text-left shadow-sm active:bg-stone-100 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
            >
              <span className="text-xl font-bold">{theme.title}</span>
              <span className="mt-1 text-base text-stone-600">
                {theme.description}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
