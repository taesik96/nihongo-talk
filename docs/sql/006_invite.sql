-- nihongo-talk 유월절 이야기: 초대 이어 가기 (2026-12-01 관리자: 발표 뒤 유월절 → 어려우면 한국 문화 체험 → 오늘 시간이 없으면 라인 교환)
-- 002_seed.sql을 다시 실행하면 관리자 화면에서 고친 챕터 내용까지 샘플로 덮어쓴다. 이 파일은 새 카드 5개와 유월절 이야기 상황극만 바꾼다.
-- Supabase 대시보드 → SQL Editor → New query에 이 파일 전체를 붙여 넣고 Run. 여러 번 실행해도 된다.
-- 관리자 화면에서 유월절 이야기 상황극을 고친 적이 있으면, 이 파일이 그것을 덮어쓴다 (카드는 새 카드 5개만 넣는다).
begin;
insert into public.items (id, chapter_id, kind, ja, reading, pron_ko, meaning_ko, sort_order, source) values
  ('mission-passover-s11', 'mission-passover', 'sentence', '過越祭が難しければ、韓国文化体験だけでもどうですか?', 'すぎこしさいがむずかしければ、かんこくぶんかたいけんだけでもどうですか?', '스기코시사이가 무즈카시케레바, 캉코쿠 붕카 타이켄다케데모 도오데스카?', '유월절이 어려우시면 한국 문화 체험만이라도 어떠세요?', 16, 'Claude 초안'),
  ('mission-passover-s12', 'mission-passover', 'sentence', '少しの時間でも大丈夫です。', 'すこしのじかんでもだいじょうぶです。', '스코시노 지칸데모 다이죠오부데스', '잠깐이라도 괜찮아요.', 17, 'Claude 초안'),
  ('mission-passover-s13', 'mission-passover', 'sentence', '今日が難しければ、ラインを交換しませんか?', 'きょうがむずかしければ、ラインをこうかんしませんか?', '쿄오가 무즈카시케레바, 라잉오 코오칸 시마셍카?', '오늘이 어려우시면 라인을 교환할까요?', 18, 'Claude 초안'),
  ('mission-passover-s14', 'mission-passover', 'sentence', '時間があるときに、ぜひ教会に来てください。', 'じかんがあるときに、ぜひきょうかいにきてください。', '지캉가 아루 토키니, 제히 쿄오카이니 키테 쿠다사이', '시간 있을 때 꼭 교회에 오세요.', 19, 'Claude 초안'),
  ('mission-passover-s15', 'mission-passover', 'sentence', '次は一緒に聖書の勉強もしませんか?', 'つぎはいっしょにせいしょのべんきょうもしませんか?', '츠기와 잇쇼니 세이쇼노 벤쿄오모 시마셍카?', '다음에는 같이 성경 공부도 할래요?', 20, 'Claude 초안')
on conflict (id) do update set chapter_id = excluded.chapter_id, kind = excluded.kind, ja = excluded.ja, reading = excluded.reading, pron_ko = excluded.pron_ko, meaning_ko = excluded.meaning_ko, sort_order = excluded.sort_order, source = excluded.source;

insert into public.scenarios (id, chapter_id, description_ko, learner_role, ai_role, setting, first_speaker, opening_item_id, reactions, goal, steps) values
  ('mission-passover-talk', 'mission-passover', '유월절 발표가 끝났어요. 내용이 어땠는지 묻고 함께 교회에 가서 유월절을 지키자고 해요. 어렵다면 한국 문화 체험을, 오늘 시간이 없다면 라인 교환을 권해요.', '유월절 발표를 마친 한국인 성도', '발표를 들은 일본인', '성도의 유월절 발표가 막 끝났다. 성도는 발표가 어땠는지 묻고 함께 교회에 가서 유월절을 지키자고 초대한다. 유월절이 부담스러우면 한국 문화 체험만이라도 오라고 하고, 오늘 시간이 없으면 라인 교환이나 다음 약속을 제안한다.', 'user', 'mission-passover-s1', '{"accept":"상대는 유월절에 관심을 보이며 궁금한 것을 묻고, 학습자가 교회에 가자고 하면 함께 가겠다고 한다.","refuse":"상대는 오늘은 시간이 없다며 공손하게 거절한다. 학습자가 라인 교환이나 다음 약속을 제안하면 좋다고 한다.","persuade":"상대는 처음에는 유월절이 부담스럽거나 시간이 없다며 망설인다. 학습자가 한국 문화 체험(한복 사진, 투호·딱지·팽이, 떡볶이·한국 과자)이나 잠깐이라도 괜찮다, 걸어서 가깝다 가운데 두 가지 이상을 말하며 다시 권하면 마음을 바꿔 함께 가겠다고 한다. 그러지 않으면 오늘은 시간이 없다고 하고, 학습자가 라인 교환이나 다음 약속을 제안하면 좋다고 한다."}'::jsonb, '상대가 함께 교회에 가겠다고 하거나(유월절 또는 한국 문화 체험), 오늘은 어렵다고 한 뒤 학습자의 라인 교환·다음 약속 제안에 답하고 끝인사를 하면 끝. 결과는 함께 교회에 가겠다고 했을 때만 수락이고, 라인 교환·다음 약속에만 답했으면 거절이다.', '["학습자가 발표 내용이 어땠는지 물으면, 상대는 감상을 짧게 말한다.","학습자가 유월절에 대해 어떻게 생각하는지 묻거나 유월절을 전하러 일본에 왔다고 하면, 상대는 짧게 답하거나 놀란다.","학습자가 함께 교회에 가서 유월절을 지키자고 하면, 상대는 정해진 반응대로 답한다. 망설이는 반응이면 이유(시간, 종교가 부담스러움 등)를 말하며 망설인다.","학습자가 한국 문화 체험만이라도, 잠깐이라도 괜찮다고 다시 권하면, 상대는 관심을 보이고 정해진 반응대로 함께 가겠다고 하거나 오늘은 시간이 없다고 한다.","오늘 시간이 없으면 학습자가 라인 교환이나 다음 약속을 제안하고, 상대는 좋다고 답하며 끝인사를 한다."]'::jsonb)
on conflict (id) do update set chapter_id = excluded.chapter_id, description_ko = excluded.description_ko, learner_role = excluded.learner_role, ai_role = excluded.ai_role, setting = excluded.setting, first_speaker = excluded.first_speaker, opening_item_id = excluded.opening_item_id, reactions = excluded.reactions, goal = excluded.goal, steps = excluded.steps;
commit;
