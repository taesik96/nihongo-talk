"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { avatarLayerMasks, avatarLayers, avatarStand, DEFAULT_LOOK, hairMaskStyle, isDefaultLook, type AvatarLook } from "@/lib/avatar";
import { josa, metNow, metWaitMs, recordTripIgnored, tripStepOf, useHeaven } from "@/lib/heaven";
import { speakJa } from "@/lib/speech";
import {
  findTripPlace,
  heightAt,
  inside,
  TRIP_H,
  TRIP_PEOPLE,
  TRIP_PLACES,
  TRIP_W,
  tripHref,
  type Point,
  type TripPerson,
  type TripPlace,
} from "@/lib/trip";
import { FOCUS_RING } from "@/lib/ui";

// 전도 여행 거리 (Step 11 데모 2차, 2026-11-30 관리자가 예시 화면을 보고 확정).
// 왼쪽 조이스틱으로 걷고, 카메라가 내 캐릭터 뒤 위에서 따라간다. 가까운 사람 머리 위에 "!"가 뜨면 [말 걸기].
// 장소 하나가 한 화면이고, 길 끝(표지판)으로 가면 다음 장소로 넘어간다.
// 게임 라이브러리 없이 React + requestAnimationFrame (사람 4~6명이라 가볍다). 움직임은 화면을 다시 그리지 않고 DOM을 바로 바꾼다.

const SAVE_KEY = "nt_trip_pos";
/** 말을 걸 수 있는 거리 (그림 px, 사람 키 415일 때) */
const TALK_RANGE = 340;
const PLAYER_SPEED = 300;
const PERSON_SPEED = 55;
/** 처음 말을 걸 때 못 들은 척 지나가 버릴 확률 (아주 가끔, 한 번 거리에 올 때 한 명까지. 2026-11-30 관리자) */
const IGNORE_RATE = 0.05;
/** 지나가 버린 사람은 평소보다 빨리 걷는다 */
const HURRY = 3;

/** 다시 만날 수 있을 때까지 남은 시간 (예: "약 3시간 뒤에", "곧") */
function waitText(ms: number): string {
  const hours = Math.ceil(ms / (60 * 60 * 1000));
  return hours <= 1 ? "1시간 안에" : `약 ${hours}시간 뒤에`;
}

/** 이번에 지나가 버릴지 (누를 때만 부른다) */
function rollPassBy(): boolean {
  return Math.random() < IGNORE_RATE;
}

type Face = "front" | "side" | "back";
/** 꾸민 캐릭터의 조각 수 (몸·머리·안경·모자) */
const AVATAR_SLOTS = 4;

type Mover = { x: number; y: number; tx: number; ty: number; wait: number; face: Face; flip: boolean; moving: boolean; phase: number };

function subscribeNothing() {
  return () => {};
}

function readSaved(): { place: string; at: Point } | null {
  try {
    const raw = window.sessionStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as { place: string; at: Point };
    return TRIP_PLACES.some((p) => p.id === data.place) ? data : null;
  } catch {
    return null;
  }
}

function save(place: string, at: Point) {
  try {
    window.sessionStorage.setItem(SAVE_KEY, JSON.stringify({ place, at }));
  } catch {
    // 저장이 막혀 있으면 다음에는 처음 자리에서 시작한다.
  }
}

function spriteOf(name: string, face: Face): string {
  if (name === "me") return `/game/trip/me-${face === "front" ? "front" : face}.webp`;
  return `/game/trip/p-${name}-${face === "back" ? "side" : face}.webp`;
}

export default function TripGame() {
  const mounted = useSyncExternalStore(subscribeNothing, () => true, () => false);
  if (!mounted) return <div className="h-[calc(100dvh-var(--nav-h))] w-full bg-[#9ac9fd]" aria-label="불러오는 중" />;
  return <Game />;
}

function Game() {
  const router = useRouter();
  const heaven = useHeaven();
  const [start] = useState(() => readSaved());
  const [placeId, setPlaceId] = useState(start?.place ?? "station");
  const place = findTripPlace(placeId);
  const people = TRIP_PEOPLE.filter((p) => p.place === placeId);
  // 12시간이 지난 사람은 다시 만날 수 있다 (2026-12-01 관리자)
  const met = heaven ? metNow(heaven) : [];
  const led = heaven?.led ?? [];

  const [nearest, setNearest] = useState<TripPerson | null>(null);
  const [banner, setBanner] = useState<string | null>(start ? null : place.name);
  const [notebook, setNotebook] = useState(false);
  const [walkedOnce, setWalkedOnce] = useState(false);

  const viewRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const spriteRefs = useRef(new Map<string, HTMLDivElement>());
  const imgRefs = useRef(new Map<string, HTMLImageElement>());
  /** 옷가게에서 꾸민 모습이면 내 캐릭터를 조각(앞·뒤·옆)으로 겹쳐 그린다 (2026-12-01 관리자: 전도할 때도 꾸민 모습으로) */
  const look: AvatarLook = heaven?.look ?? DEFAULT_LOOK;
  const custom = !isDefaultLook(look);
  const lookRef = useRef(look);
  const meStackRef = useRef<HTMLSpanElement>(null);
  const input = useRef({ x: 0, y: 0 });
  const keys = useRef(new Set<string>());
  const player = useRef<Mover>({ x: 0, y: 0, tx: 0, ty: 0, wait: 0, face: "back", flip: false, moving: false, phase: 0 });
  const movers = useRef(new Map<string, Mover>());
  const cam = useRef({ x: -1, y: -1 });
  const nearestRef = useRef<string | null>(null);
  /** 이미 말을 건 사람 (움직임 계산에서 읽는다) */
  const metRef = useRef<string[]>([]);
  const switching = useRef(false);
  /** 지금 나를 지나쳐 가는 사람 id (가까이 와도 멈추지 않는다) */
  const ignoringRef = useRef<string | null>(null);
  const ignoredThisVisit = useRef(false);
  const [ignored, setIgnored] = useState<{ person: TripPerson; done: boolean } | null>(null);
  const placedFor = useRef<string | null>(null);

  // 장소가 바뀌면 사람과 나를 그 장소에 놓는다 (다른 장소에서 걸어왔으면 goTo가 이미 내 자리를 정했다)
  useLayoutEffect(() => {
    if (placedFor.current !== place.id) {
      const at = start && start.place === place.id ? start.at : place.spawn;
      player.current = { ...player.current, x: at[0], y: at[1], tx: at[0], ty: at[1], moving: false };
      placedFor.current = place.id;
    }
    const map = new Map<string, Mover>();
    for (const p of TRIP_PEOPLE.filter((q) => q.place === place.id)) {
      map.set(p.id, { x: p.at[0], y: p.at[1], tx: p.at[0], ty: p.at[1], wait: 1 + Math.random() * 3, face: "front", flip: false, moving: false, phase: Math.random() * 6 });
    }
    movers.current = map;
    cam.current = { x: -1, y: -1 };
    // 그림을 미리 받아 둔다 (방향이 바뀔 때 깜빡이지 않게)
    for (const p of TRIP_PEOPLE.filter((q) => q.place === place.id)) for (const f of ["front", "side"] as Face[]) new Image().src = spriteOf(p.sprite, f);
    for (const f of ["front", "side", "back"] as Face[]) new Image().src = spriteOf("me", f);
  }, [place, start]);

  useEffect(() => {
    metRef.current = heaven ? metNow(heaven) : [];
  }, [heaven]);

  // 꾸민 모습이 바뀌면 다음 프레임에 조각을 다시 고른다. 세 방향 조각을 미리 받아 둔다
  useEffect(() => {
    lookRef.current = look;
    if (meStackRef.current) meStackRef.current.dataset.key = "";
    if (!isDefaultLook(look)) for (const f of ["front", "side", "back"] as Face[]) for (const src of [...avatarLayers(look, f), ...avatarLayerMasks(look, f)]) if (src) new Image().src = src;
  }, [look]);

  useEffect(() => {
    if (!banner) return;
    const timer = window.setTimeout(() => setBanner(null), 1600);
    return () => window.clearTimeout(timer);
  }, [banner]);

  // 키보드 (컴퓨터에서 시험할 때: 화살표·WASD)
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "a", "s", "d"].includes(e.key)) {
        keys.current.add(e.key);
        e.preventDefault();
      }
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  // 움직임: 한 프레임마다 위치를 계산하고 DOM을 바로 바꾼다
  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    let walkedReported = false;

    function goTo(next: TripPlace, from: TripPlace) {
      switching.current = true;
      // 내려가서 왔으면 그 장소의 "올라가는 길" 앞에, 올라가서 왔으면 아래쪽 처음 자리에 선다
      const back = next.exits.find((e) => e.to === from.id);
      const at: Point = back && back.arrow === "up" ? [back.at[0], back.at[1] + 90] : next.spawn;
      player.current = { ...player.current, x: at[0], y: at[1], tx: at[0], ty: at[1] };
      placedFor.current = next.id;
      save(next.id, at);
      setPlaceId(next.id);
      setBanner(next.name);
      window.setTimeout(() => (switching.current = false), 400);
    }

    function step(now: number) {
      // 느린 기기에서도 걸음이 줄지 않게 (한 번에 0.25초까지)
      const dt = Math.min(0.25, (now - last) / 1000);
      last = now;
      const view = viewRef.current;
      const stage = stageRef.current;
      if (!view || !stage) {
        frame = requestAnimationFrame(step);
        return;
      }
      const w = view.clientWidth;
      const h = view.clientHeight;
      // 화면 높이에 맞추고(조금 더 키워 위아래로도 따라가게), 옆으로는 카메라가 나를 따라간다
      const s = Math.max((h * 1.04) / TRIP_H, (w * 1.2) / TRIP_W);

      // ---- 나 ----
      const me = player.current;
      let ix = input.current.x;
      let iy = input.current.y;
      const k = keys.current;
      if (k.size) {
        ix = (k.has("ArrowRight") || k.has("d") ? 1 : 0) - (k.has("ArrowLeft") || k.has("a") ? 1 : 0);
        iy = (k.has("ArrowDown") || k.has("s") ? 1 : 0) - (k.has("ArrowUp") || k.has("w") ? 1 : 0);
        const len = Math.hypot(ix, iy) || 1;
        ix /= len;
        iy /= len;
      }
      const power = Math.min(1, Math.hypot(ix, iy));
      me.moving = power > 0.12 && !switching.current;
      if (me.moving) {
        if (!walkedReported) {
          walkedReported = true;
          setWalkedOnce(true);
        }
        const depth = heightAt(place, me.y) / place.depth.h1;
        const speed = PLAYER_SPEED * depth * power * dt;
        const nx = me.x + ix * speed;
        const ny = me.y + iy * speed;
        if (inside(place.walk, [nx, ny])) {
          me.x = nx;
          me.y = ny;
        } else if (inside(place.walk, [nx, me.y])) me.x = nx;
        else if (inside(place.walk, [me.x, ny])) me.y = ny;
        if (Math.abs(ix) > Math.abs(iy) * 0.9) {
          me.face = "side";
          me.flip = ix > 0;
        } else me.face = iy < 0 ? "back" : "front";
        me.phase += dt * 9;
        for (const exit of place.exits) {
          const [x0, y0, x1, y1] = exit.rect;
          if (!switching.current && me.x >= x0 && me.x <= x1 && me.y >= y0 && me.y <= y1) goTo(findTripPlace(exit.to), place);
        }
      }

      // ---- 지나가는 사람 ----
      let best: { id: string; d: number } | null = null;
      for (const person of people) {
        const m = movers.current.get(person.id);
        if (!m) continue;
        const range = (TALK_RANGE * Math.max(heightAt(place, m.y), heightAt(place, me.y))) / place.depth.h1;
        const d = Math.hypot(m.x - me.x, (m.y - me.y) * 1.1);
        const hurrying = ignoringRef.current === person.id;
        const close = d < range && !hurrying;
        // 아직 말을 걸지 않은 사람을 먼저 고른다 (이미 말한 사람이 더 가까워도)
        const score = d + (metRef.current.includes(person.id) ? 100000 : 0);
        if (close && (!best || score < best.d)) best = { id: person.id, d: score };
        if (close) {
          // 내가 가까이 오면 멈춰서 나를 본다
          m.moving = false;
          m.face = "front";
          m.flip = false;
          m.wait = Math.max(m.wait, 1.5);
          continue;
        }
        if (m.wait > 0) {
          m.wait -= dt;
          m.moving = false;
          if (m.wait <= 0) {
            // 처음 자리 둘레에서 걸어갈 곳을 고른다
            for (let i = 0; i < 12; i++) {
              const tx = person.at[0] + (Math.random() - 0.5) * 340;
              const ty = person.at[1] + (Math.random() - 0.5) * 200;
              if (inside(place.walk, [tx, ty]) && ty > 520) {
                m.tx = tx;
                m.ty = ty;
                break;
              }
            }
          }
          continue;
        }
        const dx = m.tx - m.x;
        const dy = m.ty - m.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 4) {
          m.wait = 1.5 + Math.random() * 3.5;
          m.moving = false;
          m.face = "front";
          m.flip = false;
          continue;
        }
        const depth = heightAt(place, m.y) / place.depth.h1;
        const stepLen = Math.min(dist, PERSON_SPEED * (hurrying ? HURRY : 1) * depth * dt);
        m.x += (dx / dist) * stepLen;
        m.y += (dy / dist) * stepLen;
        m.moving = true;
        m.phase += dt * 7;
        m.face = Math.abs(dx) > Math.abs(dy) * 0.6 ? "side" : dy > 0 ? "front" : "side";
        m.flip = m.face === "side" && dx > 0;
      }
      const nearId = best?.id ?? null;
      if (nearId !== nearestRef.current) {
        nearestRef.current = nearId;
        setNearest(TRIP_PEOPLE.find((p) => p.id === nearId) ?? null);
      }

      // ---- 카메라 ----
      const targetX = Math.min(Math.max(me.x * s - w / 2, 0), TRIP_W * s - w);
      const targetY = Math.min(Math.max(me.y * s - h * 0.6, 0), TRIP_H * s - h);
      if (cam.current.x < 0) cam.current = { x: targetX, y: targetY };
      cam.current.x += (targetX - cam.current.x) * Math.min(1, dt * 6);
      cam.current.y += (targetY - cam.current.y) * Math.min(1, dt * 6);
      stage.style.width = `${TRIP_W * s}px`;
      stage.style.height = `${TRIP_H * s}px`;
      stage.style.transform = `translate3d(${-cam.current.x}px, ${-cam.current.y}px, 0)`;

      // ---- 그리기 ----
      // 꾸민 내 캐릭터: 기본 캐릭터 그림과 같은 키(발끝~머리 끝)로 세우고 조각을 겹친다
      const drawMe = (stack: HTMLSpanElement, m: Mover) => {
        const el = spriteRefs.current.get("me");
        if (!el) return;
        const hh = heightAt(place, m.y) * s;
        const bob = m.moving ? Math.abs(Math.sin(m.phase)) * hh * 0.035 : 0;
        const tilt = m.moving ? Math.sin(m.phase) * 2.5 : 0;
        el.style.transform = `translate3d(${m.x * s}px, ${m.y * s}px, 0)`;
        el.style.zIndex = String(Math.round(m.y));
        el.style.setProperty("--h", `${hh}px`);
        const v = avatarStand(m.face);
        const key = `${m.face}|${JSON.stringify(lookRef.current)}`;
        if (stack.dataset.key !== key) {
          stack.dataset.key = key;
          const srcs = avatarLayers(lookRef.current, m.face);
          const masks = avatarLayerMasks(lookRef.current, m.face);
          stack.querySelectorAll("img").forEach((img, k) => {
            if (srcs[k]) {
              if (img.getAttribute("src") !== srcs[k]) img.src = srcs[k];
              img.style.display = "";
            } else img.style.display = "none";
            // 몸(올림머리 정수리)·머리카락(모자 위) 가림판
            const mask = hairMaskStyle(masks[k] ?? null);
            img.style.maskImage = img.style.webkitMaskImage = mask?.maskImage ?? "";
            img.style.maskSize = img.style.webkitMaskSize = mask?.maskSize ?? "";
          });
          stack.style.height = `calc(var(--h) * ${v.scale})`;
          stack.style.aspectRatio = `${1 / v.ratio}`;
          stack.style.bottom = `calc(var(--h) * ${-v.drop})`;
          stack.style.transformOrigin = `${v.cx * 100}% ${v.bottom * 100}%`;
        }
        stack.style.transform = `translate(${-v.cx * 100}%, ${-bob}px) rotate(${tilt}deg) scaleX(${m.flip ? -1 : 1})`;
      };
      const draw = (id: string, sprite: string, m: Mover, wide = false) => {
        const el = spriteRefs.current.get(id);
        const img = imgRefs.current.get(id);
        if (!el || !img) return;
        const hh = heightAt(place, m.y) * s * (wide ? 1.02 : 1);
        const bob = m.moving ? Math.abs(Math.sin(m.phase)) * hh * 0.035 : 0;
        const tilt = m.moving ? Math.sin(m.phase) * 2.5 : 0;
        el.style.transform = `translate3d(${m.x * s}px, ${m.y * s}px, 0)`;
        el.style.zIndex = String(Math.round(m.y));
        el.style.setProperty("--h", `${hh}px`);
        const src = spriteOf(sprite, m.face);
        if (img.dataset.src !== src) {
          img.dataset.src = src;
          img.src = src;
        }
        img.style.transform = `translate(-50%, ${-bob}px) rotate(${tilt}deg) scaleX(${m.flip ? -1 : 1})`;
      };
      const stack = meStackRef.current;
      if (stack) drawMe(stack, me);
      else draw("me", "me", me);
      for (const person of people) {
        const m = movers.current.get(person.id);
        if (m) draw(person.id, person.sprite, m, person.wide);
      }

      frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
    // people은 place에서 나온다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place]);

  const nearMet = nearest ? met.includes(nearest.id) : false;
  const canTalk = nearest !== null && !nearMet && ignored === null;

  /** 이 사람과 다음에 할 것: 처음 만남 / 발표 / 초대(유월절 이야기) / 라인 교환 / 끝 (데모 3차, 2026-11-30) */
  const nearStep = nearest && heaven ? tripStepOf(heaven, nearest.id) : "meet";

  function talk() {
    // 전도 탭에서는 한 사람과 이야기를 끝내면 다시 말을 걸 수 없다 (2026-11-30 관리자)
    if (!nearest || nearMet || nearStep === "done") return;
    const me = player.current;
    save(place.id, [me.x, me.y]);
    if (nearStep === "meet" && !ignoredThisVisit.current && rollPassBy()) {
      passBy(nearest);
      return;
    }
    // 반응(수락·거절·설득)은 그 사람 성격대로 지금 정한다 (대화하면서 알게 된다)
    router.push(tripHref(nearest, nearStep));
  }

  /** 「あの、すみません」 하고 불렀는데 못 들은 척 지나가 버린다 */
  function passBy(person: TripPerson) {
    ignoredThisVisit.current = true;
    ignoringRef.current = person.id;
    speakJa("あの、すみません。");
    const m = movers.current.get(person.id);
    const me = player.current;
    if (m) {
      // 나와 반대쪽으로 걸어간다 (걸을 수 있는 곳 안에서)
      const dir = m.x < me.x ? -1 : 1;
      for (const dist of [460, 360, 260]) {
        const tx = m.x + dir * dist;
        const ty = m.y + 60;
        if (inside(place.walk, [tx, ty])) {
          m.tx = tx;
          m.ty = ty;
          break;
        }
      }
      m.wait = 0;
    }
    setIgnored({ person, done: false });
    window.setTimeout(() => {
      recordTripIgnored(person);
      setIgnored({ person, done: true });
    }, 2600);
  }

  function closeIgnored() {
    ignoringRef.current = null;
    setIgnored(null);
  }

  let coach = "왼쪽 동그라미를 밀어서 걸어 보세요. 사람 가까이 가면 머리 위에 ! 가 떠요";
  if (walkedOnce) coach = "말을 걸고 싶은 사람에게 다가가 보세요";
  if (nearest) {
    const who = nearest.name;
    if (nearMet) coach = `${josa(who, "과와")}는 이미 이야기했어요. ${waitText(heaven && nearest ? metWaitMs(heaven, nearest.id) : 0)} 다시 만날 수 있어요`;
    else if (nearStep === "present") coach = `${josa(who, "이가")} 발표를 기다리고 있어요. [이어서]를 눌러 보세요`;
    else if (nearStep === "invite") coach = `발표를 들어 준 ${who}. 소감을 묻고 교회에 초대해 보세요`;
    else if (nearStep === "contact") coach = `${josa(who, "과와")} 라인 교환이 남았어요. [이어서]를 눌러 보세요`;
    else coach = `${who} 가까이에 왔어요. [말 걸기]를 눌러 보세요`;
  }
  if (ignored) coach = `「あの、すみません…」 ${josa(ignored.person.name, "이가")} 그냥 지나가 버렸어요`;

  return (
    <div ref={viewRef} className="relative h-[calc(100dvh-var(--nav-h))] w-full touch-none overflow-hidden bg-[#bc9e9b] select-none">
      {/* 거리 (그림 + 사람). 카메라가 이 판을 옮긴다 */}
      <div ref={stageRef} className="absolute top-0 left-0 will-change-transform">
        {/* eslint-disable-next-line @next/next/no-img-element -- 게임 판 그림은 크기를 직접 맞춘다 */}
        <img src={place.bg} alt={`${place.name} 거리`} className="absolute inset-0 size-full" draggable={false} />
        {place.exits.map((exit) => (
          <div
            key={exit.to}
            className="absolute z-[2000] flex -translate-x-1/2 -translate-y-full flex-col items-center"
            style={{ left: `${(exit.at[0] / TRIP_W) * 100}%`, top: `${(exit.at[1] / TRIP_H) * 100}%` }}
          >
            <span className="flex items-center gap-1 rounded-full bg-white/90 px-3 py-1 text-sm font-bold text-brand-800 shadow-card">
              {exit.arrow === "up" ? "↑" : "↓"} {exit.label}
            </span>
          </div>
        ))}
        {[{ id: "me", name: "나" }, ...people].map((p) => {
          const isMe = p.id === "me";
          const done = !isMe && met.includes(p.id);
          const near = nearest?.id === p.id;
          return (
            <div
              key={p.id}
              ref={(el) => {
                if (el) spriteRefs.current.set(p.id, el);
                else spriteRefs.current.delete(p.id);
              }}
              className="absolute top-0 left-0 [--h:100px]"
            >
              {/* 발밑 그림자 */}
              <span className="absolute -translate-x-1/2 -translate-y-1/2 rounded-[50%] bg-[#5b3b3b]/25 blur-[2px]" style={{ width: "calc(var(--h) * 0.42)", height: "calc(var(--h) * 0.09)" }} />
              {isMe && custom ? (
                // 꾸민 모습: 조각 4장을 겹친다 (src와 크기는 움직임 계산에서 정한다)
                <span ref={meStackRef} role="img" aria-label="나" className="absolute left-0 block">
                  {Array.from({ length: AVATAR_SLOTS }, (_, k) => (
                    // eslint-disable-next-line @next/next/no-img-element -- 움직이는 그림이라 src를 직접 바꾼다
                    <img key={k} alt="" draggable={false} className="absolute inset-0 size-full" style={{ display: "none" }} />
                  ))}
                </span>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- 움직이는 그림이라 src를 직접 바꾼다
                <img
                  ref={(el) => {
                    if (el) imgRefs.current.set(p.id, el);
                    else imgRefs.current.delete(p.id);
                  }}
                  alt={isMe ? "나" : p.name}
                  draggable={false}
                  className="absolute bottom-0 left-0 max-w-none origin-bottom"
                  style={{ height: "var(--h)" }}
                />
              )}
              {/* 머리 위 표시 */}
              <div className="absolute left-0 flex -translate-x-1/2 flex-col items-center gap-0.5" style={{ bottom: isMe && custom && look.hat ? "calc(var(--h) * 1.12 + 6px)" : "calc(var(--h) + 6px)" }}>
                {isMe ? (
                  <span className="rounded-full bg-brand-700 px-2 text-sm font-bold text-white shadow-card">나</span>
                ) : near ? (
                  <>
                    <span className={`flex size-9 items-center justify-center rounded-full border-[3px] border-white text-xl font-extrabold text-white shadow-card ${done ? "bg-emerald-600" : "trip-ping bg-gold-500"}`}>
                      {done ? "✓" : "!"}
                    </span>
                    <span className="rounded-full bg-white/95 px-2 text-sm font-bold whitespace-nowrap text-slate-800 shadow-card">{(p as TripPerson).name}</span>
                  </>
                ) : (
                  <span className={`flex size-7 items-center justify-center rounded-full text-base font-extrabold shadow-card ${done ? "bg-emerald-100 text-emerald-700" : "bg-white/85 text-slate-500"}`}>
                    {done ? "✓" : "?"}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 위쪽: 홈, 장소, 전도 수첩. 375px 휴대폰에 한 줄로 들어가게, 좁으면 장소 이름이 줄어든다 */}
      <div className="absolute inset-x-0 top-0 z-[3000] flex items-center gap-1.5 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        {/* 홈 버튼 (2026-11-30 관리자: 뒤로 화살표만으로는 홈으로 가는 줄 몰랐다) */}
        <Link
          href="/"
          prefetch
          aria-label="HOME으로 가기"
          className={`flex min-h-12 shrink-0 items-center gap-1 rounded-full bg-white/90 px-3 text-base font-bold whitespace-nowrap text-brand-900 shadow-card ${FOCUS_RING}`}
        >
          <svg viewBox="0 0 24 24" className="size-6 text-brand-700" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3.5 11L12 4l8.5 7" />
            <path d="M5.5 9.5V20h4.5v-5.5h4V20h4.5V9.5" />
          </svg>
          홈
        </Link>
        <span className="flex min-h-10 min-w-0 items-center rounded-full bg-white/90 px-3 text-base font-bold text-brand-900 shadow-card">
          <span className="truncate">{place.name}</span>
        </span>
        <span className="flex-1" />
        <button
          type="button"
          onClick={() => setNotebook(true)}
          className={`flex min-h-12 shrink-0 items-center gap-1 rounded-full bg-white/90 px-2.5 text-[0.9rem] font-bold whitespace-nowrap text-gold-800 shadow-card ${FOCUS_RING}`}
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="#F59E0B" aria-hidden="true">
            <path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z" />
          </svg>
          인도 {led.length}·용기 {heaven?.courage ?? 0}
        </button>
      </div>

      <p className="absolute top-[calc(max(0.75rem,env(safe-area-inset-top))+3.75rem)] left-1/2 z-[3000] w-[88%] max-w-sm -translate-x-1/2 rounded-2xl bg-white/92 px-4 py-2 text-center text-base font-medium text-slate-800 shadow-card">
        {coach}
      </p>

      {banner && (
        <div className="pointer-events-none absolute inset-x-0 top-1/3 z-[3500] flex justify-center">
          <span className="trip-banner rounded-3xl bg-white/90 px-6 py-3 text-2xl font-bold text-brand-900 shadow-float">{banner}</span>
        </div>
      )}

      <Joystick
        onSteer={(x, y) => {
          input.current = { x, y };
        }}
      />

      <button
        type="button"
        onClick={talk}
        disabled={!canTalk}
        className={`absolute right-5 bottom-[max(1.25rem,calc(var(--bar-safe)+1rem))] z-[3000] flex size-28 flex-col items-center justify-center gap-0.5 rounded-full border-[5px] border-white text-lg font-extrabold shadow-float transition-colors ${FOCUS_RING} ${
          canTalk ? "bg-gold-500 text-white active:scale-95" : "bg-slate-300/90 text-slate-600"
        }`}
      >
        <svg viewBox="0 0 24 24" className="size-9" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 5h16v10H9l-5 4z" />
        </svg>
        {nearest && !nearMet && nearStep !== "meet" ? "이어서" : "말 걸기"}
      </button>

      {ignored?.done && (
        <div className="absolute inset-0 z-[4000] flex items-end bg-slate-900/40">
          <section role="dialog" aria-label="지나가 버렸어요" className="w-full rounded-t-3xl bg-white px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <h2 className="text-xl font-bold">{josa(ignored.person.name, "이가")} 그냥 지나가 버렸어요</h2>
            <p className="mt-2 text-base text-slate-700">바빠서 못 들었나 봐요. 괜찮아요! 먼저 말을 건 것만으로도 큰 용기예요.</p>
            <p className="mt-3 inline-flex rounded-full bg-gold-50 px-3 py-1 text-base font-bold text-gold-800">용기 +1 · +100</p>
            <button type="button" onClick={closeIgnored} className={`mt-4 min-h-12 w-full rounded-2xl bg-brand-600 text-lg font-bold text-white ${FOCUS_RING}`}>
              다른 사람 찾기
            </button>
          </section>
        </div>
      )}

      {notebook && <Notebook onClose={() => setNotebook(false)} led={led} courage={heaven?.courage ?? 0} />}
    </div>
  );
}

/** 왼쪽 아래 조이스틱: 누른 채로 밀면 그쪽으로 걷는다 (세기도 민 만큼) */
function Joystick({ onSteer }: { onSteer: (x: number, y: number) => void }) {
  const baseRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const active = useRef(false);

  function move(e: ReactPointerEvent<HTMLDivElement>) {
    const base = baseRef.current;
    if (!base || !active.current) return;
    const rect = base.getBoundingClientRect();
    const r = rect.width / 2;
    let dx = e.clientX - (rect.left + r);
    let dy = e.clientY - (rect.top + r);
    const len = Math.hypot(dx, dy);
    const max = r * 0.62;
    if (len > max) {
      dx = (dx / len) * max;
      dy = (dy / len) * max;
    }
    setKnob({ x: dx, y: dy });
    onSteer(dx / max, dy / max);
  }
  function end() {
    active.current = false;
    setKnob({ x: 0, y: 0 });
    onSteer(0, 0);
  }

  return (
    <div
      ref={baseRef}
      role="application"
      aria-label="조이스틱: 누른 채로 밀면 걸어요 (컴퓨터에서는 화살표 키)"
      onPointerDown={(e) => {
        active.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      className="absolute bottom-[max(1rem,calc(var(--bar-safe)+0.75rem))] left-5 z-[3000] size-32 touch-none rounded-full border-4 border-white/85 bg-white/35 shadow-[inset_0_0_0_10px_rgba(255,255,255,0.15)] backdrop-blur-[2px]"
    >
      <span
        className="absolute top-1/2 left-1/2 size-14 rounded-full bg-white shadow-float"
        style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
      />
    </div>
  );
}

function Notebook({ onClose, led, courage }: { onClose: () => void; led: { id: string; name: string; day: string }[]; courage: number }) {
  return (
    <div className="absolute inset-0 z-[4000] flex items-end bg-slate-900/40" onClick={onClose}>
      <section
        role="dialog"
        aria-label="전도 수첩"
        onClick={(e) => e.stopPropagation()}
        className="w-full rounded-t-3xl bg-white px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
      >
        <h2 className="text-xl font-bold">전도 수첩</h2>
        <p className="mt-1 text-base text-slate-700">
          인도한 분 <b>{led.length}</b>명 · 용기를 낸 횟수 <b>{courage}</b>번
        </p>
        <p className="mt-1 text-base text-slate-600">교회에 오기로 하면 +500, 거절당해도 용기 포인트 +100</p>
        {led.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {led.map((p) => (
              <li key={p.id} className="rounded-full bg-gold-50 px-3 py-1 text-sm font-semibold text-gold-800">
                {p.name} · {p.day}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-sm text-slate-500">
          데모에서는 첫 만남 → 발표 → 유월절 초대 → 라인 교환까지 해 볼 수 있어요. 교회 가는 길 → 침례 권면으로 이어지는 것은 다음에 만들어요. 인도한 분은 나중에 내 천국 마을의 주민이 돼요.
        </p>
        {/* 현장 카드 (2026-12-01): 실제 전도 나가기 전에 볼 문장 모음 */}
        <Link href="/trip/cards" prefetch className={`mt-4 flex min-h-12 w-full items-center justify-center rounded-2xl border border-brand-200 bg-white text-lg font-bold text-brand-800 ${FOCUS_RING}`}>
          현장 카드 보기 (전도 문장 모음)
        </Link>
        <button type="button" onClick={onClose} className={`mt-3 min-h-12 w-full rounded-2xl bg-brand-600 text-lg font-bold text-white ${FOCUS_RING}`}>
          닫기
        </button>
      </section>
    </div>
  );
}
