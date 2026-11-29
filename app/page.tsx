"use client";
import { Button } from "../components/ui/button";
import { useEffect, useState, useRef } from "react";
import {
  BookOpen,
  House,
  LibraryBig,
  ChartNoAxesCombined,
  UserRound,
  Clock3,
  Headphones,
  Mic,
  VolumeX,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Play,
  Sparkles,
  RotateCcw,
  Plus,
  CalendarDays,
  Bookmark,
  Settings,
  Layers3,
  CircleCheck,
  Upload,
  Search,
  Volume2,
  Pause,
  Globe2,
  Menu,
  ExternalLink,
  X,
  Newspaper,
  Film,
  Coffee,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { createClient } from "@supabase/supabase-js";
import type { Session as AuthSession } from "@supabase/supabase-js";
import {
  buildProject,
  catalog,
  complete,
  defaultProfile,
  environments,
  frenchWords,
  goals,
  initial,
  languages,
  methods,
  patterns,
  projectProgress,
  projectsFor,
  recommend,
  replan,
  reviewWord,
  skills,
  topics,
} from "../lib/learning";
import type {
  Project,
  Chunk,
  Profile,
  State,
  Lang,
  Word,
  Slot,
} from "../lib/learning";

const nav = [
  ["home", "홈", House],
  ["curriculum", "커리큘럼", Layers3],
  ["library", "라이브러리", LibraryBig],
  ["growth", "성장 기록", ChartNoAxesCombined],
  ["my", "MY", UserRound],
] as const;
const utilities = [
  ["words", "단어장", Bookmark],
  ["schedule", "자투리 시간 관리", CalendarDays],
  ["settings", "설정", Settings],
] as const;
const titles: Record<string, string> = Object.fromEntries(
  [
    ...nav,
    ...utilities,
    ["landing", "2C2 소개"],
    ["auth", "로그인 및 회원가입"],
    ["onboarding", "학습 계획 설정"],
    ["learn", "학습"],
    ["finish", "학습 완료"],
    ["project", "학습 프로젝트"],
    ["upload", "나의 자료 추가"],
    ["analysis", "자료 분석 결과"],
  ].map(([key, value]) => [key, value]),
);
const flags = { fr: "🇫🇷", en: "🇬🇧", ja: "🇯🇵", es: "🇪🇸" };
const locales = { fr: "fr-FR", en: "en-GB", ja: "ja-JP", es: "es-ES" };
const greeting = { fr: "Bonjour", en: "Hello", ja: "こんにちは", es: "¡Hola" };
const environmentIcons = [VolumeX, Headphones, Mic];
const timestamp = () => Date.now();
const dateKey = (date: string | number | Date) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(
    new Date(date),
  );
const supabase =
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ? createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      )
    : null;
let speechToken = 0;
const storeKey = "2c2-study-v1";
const local = (key: string) => {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") as State | null;
  } catch {
    return null;
  }
};
const event = (state: State, name: string, data?: unknown): State => ({
  ...state,
  events: [
    ...state.events,
    { name, date: new Date().toISOString(), data },
  ].slice(-5000),
});
const minutesFor = (project: Project) =>
  project.chunks.reduce((sum, c) => sum + c.minutes, 0);
const selector = (a: string[], v: string) =>
  a.includes(v) ? a.filter((x) => x !== v) : [...a, v];
type Target = { project: Project; chunk: Chunk };

export default function App() {
  const [state, setState] = useState<State>(initial);
  const [hydrated, setHydrated] = useState(false);
  const [auth, setAuth] = useState<AuthSession | null>(null);
  const [page, setPage] = useState("home");
  const [minutes, setMinutes] = useState(5);
  const [customTime, setCustomTime] = useState(false);
  const [alt, setAlt] = useState(0);
  const [target, setTarget] = useState<Target | null>(null);
  const [projectId, setProjectId] = useState("economy");
  const [limit, setLimit] = useState<number | null>(null);
  const [answer, setAnswer] = useState("");
  const [visible, setVisible] = useState(false);
  const [lookup, setLookup] = useState("");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reschedule, setReschedule] = useState(false);
  const [remaining, setRemaining] = useState(3);
  const [speed, setSpeed] = useState(1);
  const [repeat, setRepeat] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [profile, setProfile] = useState<Profile>(defaultProfile);
  const [step, setStep] = useState(0);
  const [diagnose, setDiagnose] = useState(false);
  const [diagnostic, setDiagnostic] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [libraryLang, setLibraryLang] = useState<Lang | null>(null);
  const [type, setType] = useState("전체");
  const [level, setLevel] = useState("전체");
  const [topic, setTopic] = useState("전체");
  const [skillFilter, setSkillFilter] = useState("전체");
  const [maxTime, setMaxTime] = useState(0);
  const [savedFilter, setSavedFilter] = useState(false);
  const [material, setMaterial] = useState("");
  const [materialTitle, setMaterialTitle] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [mode, setMode] = useState("텍스트");
  const [analysis, setAnalysis] = useState<{
    project: Project;
    summary: string;
    terms: string[];
    grammar: string[];
    origin: string;
  } | null>(null);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [register, setRegister] = useState(true);
  const [review, setReview] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [slot, setSlot] = useState<Omit<Slot, "id">>({
    title: "",
    start: "08:30",
    end: "09:00",
    environment: 0,
  });
  const [menu, setMenu] = useState(false);
  const [offline, setOffline] = useState(false);
  const [survey, setSurvey] = useState(false);
  const pending = useRef<Promise<unknown>>(Promise.resolve());
  const [started, setStarted] = useState(0);
  const [now, setNow] = useState(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    let active = true;
    const update = async (session: AuthSession | null) => {
      if (!active) return;
      const key = session ? storeKey + ":" + session.user.id : storeKey;
      const stored = local(key);
      let result = stored;
      if (session && !stored && supabase) {
        const { data } = await supabase
          .from("learning_state")
          .select("snapshot")
          .eq("user_id", session.user.id)
          .maybeSingle();
        result = data?.snapshot as State | null;
      }
      if (!active) return;
      setAuth(session);
      setState({ ...initial, ...result });
      setHydrated(true);
    };
    if (supabase) {
      const client = supabase;
      void client.auth.getSession().then(({ data }) => update(data.session));
      const { data } = client.auth.onAuthStateChange((kind, session) => {
        if (
          kind === "SIGNED_IN" ||
          kind === "SIGNED_OUT" ||
          kind === "TOKEN_REFRESHED"
        )
          setTimeout(() => {
            void update(session);
          }, 0);
      });
      return () => {
        active = false;
        data.subscription.unsubscribe();
      };
    }
    void update(null);
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production")
      void navigator.serviceWorker.register("/sw.js").catch(() => {});
    const sync = () => setOffline(!navigator.onLine);
    const hash = () => {
      const route = location.hash.slice(1);
      setPage(
        route in titles &&
          !["learn", "finish", "analysis", "project"].includes(route)
          ? route
          : "home",
      );
    };
    window.addEventListener("popstate", hash);
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    hash();
    sync();
    return () => {
      window.removeEventListener("popstate", hash);
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        auth ? storeKey + ":" + auth.user.id : storeKey,
        JSON.stringify(state),
      );
    } catch {}
    if (auth && supabase && !offline) {
      const client = supabase;
      const user_id = auth.user.id;
      const timer = setTimeout(() => {
        pending.current = pending.current
          .then(async () => {
            const { error } = await client
              .from("learning_state")
              .upsert({ user_id, snapshot: state });
            if (error)
              setMessage(
                "클라우드 저장을 완료하지 못했어요. 이 기기에 학습 기록을 저장했어요.",
              );
          })
          .catch(() => {});
      }, 450);
      return () => clearTimeout(timer);
    }
  }, [state, hydrated, auth, offline]);
  useEffect(() => {
    const sync = () => setNow(Date.now());
    const first = setTimeout(sync, 0);
    const interval = setInterval(sync, 15000);
    return () => {
      clearTimeout(first);
      clearInterval(interval);
    };
  }, []);
  useEffect(() => {
    if (hydrated && page === "home") {
      const timer = setTimeout(
        () =>
          setState((s) =>
            event(event(s, "home_viewed"), "recommendation_generated", {
              environment: s.environment,
            }),
          ),
        0,
      );
      return () => clearTimeout(timer);
    }
  }, [hydrated, page]);

  const all = projectsFor(state);
  const primary =
    all.find((p) => state.active.includes(p.id)) ??
    all.find((p) => !state.excluded?.includes(p.id));
  const activeProjects = all.filter(
    (p) => state.active.includes(p.id) || p.id === primary?.id,
  );
  const sessions = state.completed;
  const today = sessions.filter((s) => dateKey(s.date) === dateKey(now));
  const todayMinutes = today.reduce((a, s) => a + s.minutes, 0);
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(now - (6 - i) * 86400000);
    return {
      day: dateKey(day).slice(5),
      minutes: sessions
        .filter((s) => dateKey(s.date) === dateKey(day))
        .reduce((n, s) => n + s.minutes, 0),
    };
  });
  const weekMinutes = week.reduce((n, d) => n + d.minutes, 0);
  const due = state.words.filter(
    (w) =>
      Date.parse(w.due) <=
      Math.max(now, ...state.words.map((w) => Date.parse(w.added))),
  );
  const candidates = recommend(state, minutes, state.environment);
  const reviewFirst =
    due.length > 0 &&
    minutes >= 3 &&
    minutes <= 5 &&
    (alt === 0 || !candidates.length);
  const chosen =
    candidates[
      (reviewFirst
        ? 0
        : Math.max(
            0,
            alt - (due.length && minutes >= 3 && minutes <= 5 ? 1 : 0),
          )) % Math.max(1, candidates.length)
    ];
  const recorded = target ? (state.positions[target.chunk.id] ?? 0) : 0;
  const position = target
    ? Math.min(recorded, target.chunk.activities.length - 1)
    : 0;
  const activity = target?.chunk.activities[position];
  const detail = [...catalog, ...state.custom].find((p) => p.id === projectId);
  const libraryItems = [...catalog, ...state.custom].filter(
    (p) => p.lang === (libraryLang ?? state.profile.lang),
  );
  const readingWords =
    target?.project.id === "economy" &&
    target.chunk.skill === "독해" &&
    activity
      ? frenchWords.filter(([word]) =>
          activity.text.toLowerCase().includes(
            word
              .toLowerCase()
              .replace(/^(le |les |un )/, "")
              .replace(/^l’/, ""),
          ),
        )
      : [];
  const selectedWord = state.words.find((w) => w.id === review);
  const lang = state.profile.lang;
  function stopAudio() {
    speechToken++;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }
  function go(route: string) {
    stopAudio();
    setPage(route);
    setMenu(false);
    setMessage("");
    history.pushState(
      null,
      "",
      route === "home" ? location.pathname : "#" + route,
    );
    window.scrollTo(0, 0);
  }
  function log(name: string, data?: unknown) {
    setState((s) => event(s, name, data));
  }
  function selectTime(n: number) {
    const value = Math.max(1, Math.min(180, n));
    setMinutes(value);
    setAlt(0);
    setState((s) =>
      event(
        event(s, "available_time_selected", value),
        "recommendation_generated",
        { minutes: value, environment: s.environment },
      ),
    );
  }
  function selectEnvironment(n: number) {
    setAlt(0);
    setState((s) =>
      event(
        event({ ...s, environment: n }, "environment_selected", n),
        "recommendation_generated",
        { minutes, environment: n },
      ),
    );
  }
  function start(item: Target, accepted = false) {
    setTarget(item);
    setLimit(null);
    setPaused(false);
    setReschedule(false);
    setAnswer("");
    setFeedback("");
    setVisible(false);
    setLookup("");
    setRepeat(false);
    setSpeed(1);
    setSurvey(false);
    setStarted(timestamp());
    setState((s) => {
      let next = event(
        { ...s, paused: item.chunk.id },
        s.positions[item.chunk.id] || s.paused === item.chunk.id
          ? "learning_resumed"
          : "learning_started",
        item.chunk.id,
      );
      if (accepted)
        next = event(next, "recommendation_accepted", item.chunk.id);
      return next;
    });
    go("learn");
  }
  function pause(exit: boolean) {
    if (!target) return;
    stopAudio();
    const id = target.chunk.id;
    const elapsed = paused ? 0 : Math.max(0, timestamp() - started);
    setState((s) =>
      event(
        {
          ...s,
          paused: id,
          spentMs: { ...s.spentMs, [id]: (s.spentMs?.[id] ?? 0) + elapsed },
        },
        exit ? "learning_abandoned" : "learning_paused",
        id,
      ),
    );
    if (exit) go("home");
    else setPaused(true);
  }
  function finish() {
    if (!target) return;
    const elapsed =
      timestamp() - started + (state.spentMs?.[target.chunk.id] ?? 0);
    const duration = Math.max(1, Math.round(elapsed / 60000));
    setSurvey((sessions.length + 1) % 3 === 0);
    setState((s) => {
      const next = complete(s, target.project, target.chunk, duration);
      if (next === s) return s;
      const recorded = event(next, "learning_completed", target.chunk.id);
      return projectProgress(target.project, next) === 100 &&
        projectProgress(target.project, s) < 100
        ? event(recorded, "project_completed", target.project.id)
        : recorded;
    });
    go("finish");
  }
  function advance() {
    if (!target) return;
    if (position + 1 === target.chunk.activities.length) {
      finish();
      return;
    }
    const next = position + 1;
    const id = target.chunk.id;
    const elapsed = limit === next ? 0 : Math.max(0, timestamp() - started);
    if (limit !== next) setStarted(timestamp());
    setState((s) => ({
      ...s,
      positions: { ...s.positions, [id]: next },
      spentMs: { ...s.spentMs, [id]: (s.spentMs?.[id] ?? 0) + elapsed },
    }));
    stopAudio();
    setAnswer("");
    setFeedback("");
    setVisible(false);
    setLookup("");
    if (limit === next) pause(true);
  }
  function play(text: string, language: Lang = lang, loop = false) {
    if (!("speechSynthesis" in window)) {
      setMessage(
        "이 브라우저에서는 음성 재생을 지원하지 않아요. 스크립트를 읽으며 학습할 수 있어요.",
      );
      return;
    }
    stopAudio();
    const token = speechToken;
    const run = () => {
      if (token !== speechToken) return;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = locales[language];
      utterance.rate = speed;
      utterance.onend = () => {
        if (token === speechToken) {
          if (loop) setTimeout(run, 500);
          else setSpeaking(false);
        }
      };
      utterance.onerror = () => {
        if (token === speechToken) setSpeaking(false);
      };
      setSpeaking(true);
      window.speechSynthesis.speak(utterance);
    };
    run();
  }
  function voiceInput() {
    type Recognition = {
      lang: string;
      onresult: ((e: { results: { transcript: string }[][] }) => void) | null;
      onerror: (() => void) | null;
      start: () => void;
    };
    const browser = window as unknown as {
      SpeechRecognition?: new () => Recognition;
      webkitSpeechRecognition?: new () => Recognition;
    };
    const Speech = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    if (!Speech) {
      setMessage(
        "이 브라우저에서는 음성 입력을 지원하지 않아요. 답변을 직접 입력할 수 있어요.",
      );
      return;
    }
    const input = new Speech();
    input.lang = locales[target?.project.lang ?? lang];
    input.onresult = (e) => setAnswer(e.results[0][0].transcript);
    input.onerror = () =>
      setMessage("마이크를 사용할 수 없어요. 답변을 직접 입력해 주세요.");
    try {
      input.start();
    } catch {
      input.onerror();
    }
  }
  function addWord(a: NonNullable<typeof activity>, p: Project) {
    if (!a.word) return;
    const term = a.word;
    setState((s) =>
      s.words.some((w) => w.id === p.id + term)
        ? s
        : {
            ...s,
            words: [
              ...s.words,
              {
                id: p.id + term,
                term,
                meaning: a.note,
                example: a.text,
                source: p.title,
                added: new Date().toISOString(),
                due: new Date().toISOString(),
                correct: 0,
                attempts: 0,
                streak: 0,
              },
            ],
          },
    );
  }
  function openProject(id: string) {
    setProjectId(id);
    go("project");
  }
  function addProject(p: Project) {
    setState((s) => ({
      ...s,
      active: s.active.includes(p.id) ? s.active : [...s.active, p.id],
      excluded: s.excluded?.filter((id) => id !== p.id),
    }));
  }
  function firstChunk(p: Project) {
    const done = new Set(sessions.map((s) => s.id));
    return p.chunks.find(
      (c) =>
        !done.has(c.id) &&
        c.requires.every((id) => done.has(id)) &&
        c.environment <= state.environment,
    );
  }
  async function ai(kind: string, input: unknown) {
    if (!supabase) return null;
    const result = await fetch("/api/ai", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(auth ? { Authorization: "Bearer " + auth.access_token } : {}),
      },
      body: JSON.stringify({ kind, input }),
      signal: AbortSignal.timeout(28000),
    });
    if (result.status === 503) return null;
    if (!result.ok) {
      const body = await result.json().catch(() => null);
      throw new Error(
        body?.error ||
          "AI 응답을 받지 못했어요. 다시 시도하거나 내용을 저장해 두세요.",
      );
    }
    return result.json();
  }
  async function checkAnswer() {
    if (!activity || !target) return;
    if (activity.word && activity.note.includes(" · ")) {
      const meaning = activity.note.split(" · ")[0];
      if (answer.trim() === meaning) {
        setFeedback("맞았어요. " + activity.note);
        return;
      }
    }
    if (activity.answer) {
      const normalize = (s: string) =>
        s
          .toLowerCase()
          .normalize("NFKC")
          .replace(/[^\p{L}\p{N}]/gu, "");
      setFeedback(
        normalize(answer) === normalize(activity.answer)
          ? "맞았어요. " + activity.note
          : "모범 답안 · " + activity.answer + "\n" + activity.note,
      );
      return;
    }
    setBusy(true);
    try {
      const result = await ai("tutor", {
        text: activity.text,
        response: answer,
        level: state.profile.level,
        lang: target.project.lang,
        skill: target.chunk.skill,
      });
      setFeedback(
        result
          ? "AI 튜터 · " + result.feedback + "\n" + result.suggestion
          : "데모 안내 · " +
              activity.note +
              "\n내 답변을 원문과 대조하고, 이유나 예시를 하나 더 구체적으로 적어 보세요.",
      );
    } catch (e) {
      setFeedback((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function beginOnboarding(fresh = false) {
    setProfile(
      fresh ? { ...defaultProfile, goals: [], topics: [] } : state.profile,
    );
    setStep(0);
    setDiagnostic([]);
    setDiagnose(false);
    log("onboarding_started");
    go("onboarding");
  }
  async function savePlan() {
    setBusy(true);
    setMessage("");
    try {
      const output = await ai("plan", profile);
      setState((s) => {
        const preferred = catalog
          .filter((p) => p.lang === profile.lang)
          .sort(
            (a, b) =>
              Number(
                profile.goals.some((g) => g.includes(b.type)) ||
                  profile.topics.includes(b.topic),
              ) -
              Number(
                profile.goals.some((g) => g.includes(a.type)) ||
                  profile.topics.includes(a.topic),
              ),
          )[0];
        return event(
          {
            ...s,
            profile,
            environment: profile.environment,
            aiPlan: output ?? undefined,
            active: s.active.some((id) =>
              [...catalog, ...s.custom].some(
                (p) => p.id === id && p.lang === profile.lang,
              ),
            )
              ? s.active
              : [...s.active, ...(preferred ? [preferred.id] : [])],
          },
          "onboarding_completed",
        );
      });
      go("home");
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function analyze() {
    setMessage("");
    let validUrl: string | undefined;
    if (sourceUrl.trim()) {
      try {
        const parsed = new URL(sourceUrl);
        if (!["http:", "https:"].includes(parsed.protocol)) throw Error();
        validUrl = parsed.href;
      } catch {
        setMessage("http 또는 https 주소를 입력해 주세요.");
        return;
      }
    }
    if (!material.trim()) {
      setMessage(
        validUrl
          ? "URL의 원문을 읽을 수 없어요. 본문이나 자막을 붙여 넣거나 링크만 저장할 수 있어요."
          : "분석할 텍스트를 입력해 주세요.",
      );
      return;
    }
    setBusy(true);
    try {
      const clean = material.trim().slice(0, 16000);
      const basicTitle =
        materialTitle.trim() || clean.split(/[\n.!?。]/)[0].slice(0, 45);
      const result = await ai("analyze", {
        text: clean,
        level: state.profile.level,
        lang,
        title: basicTitle,
      });
      const detected: Lang = /[ぁ-ゖァ-ヺ]/.test(clean)
        ? "ja"
        : /\b(les|une|avec|sont|dans|des|est)\b/i.test(clean)
          ? "fr"
          : /[¿¡ñ]|\b(una|los|para|está)\b/i.test(clean)
            ? "es"
            : lang;
      const id = crypto.randomUUID();
      const p = buildProject(
        id,
        result?.title || basicTitle,
        "나의 자료",
        "나의 자료",
        result?.language ?? detected,
        result?.level || state.profile.level,
        clean,
        "사용자가 제공한 자료",
        validUrl,
      );
      if (result?.chunks) {
        p.chunks = result.chunks.map(
          (
            c: Omit<Chunk, "id" | "requires"> & { requires: number[] },
            i: number,
          ) => ({
            ...c,
            id: id + "-" + i,
            requires: c.requires.filter((n) => n < i).map((n) => id + "-" + n),
          }),
        );
        p.goal = result.objective;
      }
      setAnalysis({
        project: p,
        summary: result?.summary || clean.slice(0, 190),
        terms:
          result?.terms ??
          (clean.match(/[\p{L}’'-]{4,}/gu) ?? [])
            .map((w) => w.toLowerCase())
            .filter((w, i, words) => words.indexOf(w) === i)
            .slice(0, 8),
        grammar: result?.grammar ?? [],
        origin: result ? "OpenAI 분석" : "데모 · 원문을 활용한 규칙 기반 분해",
      });
      log("custom_content_uploaded", { characters: clean.length });
      go("analysis");
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function readFile(file?: File) {
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      setMessage("15MB 이하의 파일을 선택해 주세요.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      let text = "";
      if (/\.(txt|srt|vtt)$/i.test(file.name)) {
        text = await file.text();
        if (/\.(srt|vtt)$/i.test(file.name))
          text = text
            .split("\n")
            .filter((l) => !/^(\s*\d+\s*$|WEBVTT|.*-->)/.test(l))
            .join("\n");
      } else if (/\.pdf$/i.test(file.name)) {
        const pdf = await import("pdfjs-dist");
        pdf.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/build/pdf.worker.min.mjs",
          import.meta.url,
        ).toString();
        const doc = await pdf.getDocument({ data: await file.arrayBuffer() })
          .promise;
        const pages = [];
        for (let n = 1; n <= Math.min(doc.numPages, 30); n++) {
          const page = await doc.getPage(n);
          pages.push(
            (await page.getTextContent()).items
              .map((item) => ("str" in item ? item.str : ""))
              .join(" "),
          );
        }
        text = pages.join("\n");
        await doc.destroy();
        if (!text.trim())
          throw Error(
            "PDF에서 텍스트를 읽지 못했어요. 복사 가능한 본문을 붙여 넣어 주세요.",
          );
      } else if (/\.(mp3|m4a|wav|webm|mp4)$/i.test(file.name)) {
        const form = new FormData();
        form.set("file", file);
        const response = await fetch("/api/transcribe", {
          method: "POST",
          body: form,
          headers: auth ? { Authorization: "Bearer " + auth.access_token } : {},
        });
        const data = await response.json();
        if (!response.ok) throw Error(data.error);
        text = data.text;
      } else
        throw Error(
          "TXT, PDF, SRT, VTT 또는 지원되는 오디오 파일을 선택해 주세요.",
        );
      setMaterial(text.slice(0, 16000));
      setMaterialTitle(file.name.replace(/\.[^.]+$/, ""));
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function authenticate(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    if (!supabase) {
      beginOnboarding(true);
      return;
    }
    setBusy(true);
    try {
      const result = register
        ? await supabase.auth.signUp({ email, password })
        : await supabase.auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
      if (!result.data.session)
        setMessage("이메일의 확인 링크를 누른 다음 로그인해 주세요.");
      else if (register) beginOnboarding(true);
      else go("home");
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const progress = (value: number) => (
    <div className="progress" role="progressbar" aria-valuenow={value}>
      <span style={{ width: Math.min(100, value) + "%" }} />
    </div>
  );
  const link = (text: string, fn: () => void) => (
    <button className="text-button" onClick={fn}>
      {text}
      <ChevronRight size={16} />
    </button>
  );
  const heading = (title: string, sub: string) => (
    <div className="page-heading">
      <h1>{title}</h1>
      <p>{sub}</p>
    </div>
  );
  const playButton = (text: string, language: Lang = lang) => (
    <Button
      variant="outline"
      onClick={() => (speaking ? stopAudio() : play(text, language, repeat))}
    >
      {speaking ? <Pause size={17} /> : <Volume2 size={17} />}{" "}
      {speaking ? "재생 멈춤" : "음성 듣기"}
    </Button>
  );
  const chips = (
    values: string[],
    selected: string[],
    change: (value: string) => void,
  ) => (
    <div className="chips">
      {values.map((v) => (
        <button
          key={v}
          className={selected.includes(v) ? "selected" : ""}
          aria-pressed={selected.includes(v)}
          onClick={() => change(v)}
        >
          {v}
        </button>
      ))}
    </div>
  );
  const reviewUpdate = (word: Word, correct: boolean) => {
    setState((s) => ({
      ...s,
      words: s.words.map((w) =>
        w.id === word.id ? reviewWord(w, correct) : w,
      ),
    }));
    setReview(null);
    setRevealed(false);
    setMessage("복습 결과에 맞춰 다음 복습 시간을 정했어요.");
  };
  const rec = reviewFirst
    ? {
        title: "기억할 표현 복습하기",
        skill: "어휘",
        minutes: 3,
        project: "나의 단어장",
        description: "복습할 때가 된 표현을 떠올려 보세요.",
        reason: "기억이 흐려질 때 다시 떠올리면 더 오래 남아요.",
      }
    : chosen
      ? {
          title: chosen.chunk.title,
          skill: chosen.chunk.skill,
          minutes: chosen.chunk.minutes,
          project: chosen.project.title,
          description:
            chosen.chunk.id === "economy-v"
              ? "프랑스 경제 뉴스의 내용을 이해하는 데 필요한 핵심 단어를 익혀요."
              : chosen.project.goal + ".",
          reason:
            state.paused === chosen.chunk.id
              ? "지난번에 멈춘 활동부터 이어서 할 수 있어요."
              : chosen.chunk.requires.length
                ? "앞서 익힌 표현을 원문에서 활용해 볼 차례예요."
                : `지금 가진 ${minutes}분, 현재 환경에서 바로 시작할 수 있어요.`,
        }
      : null;
  const resume = all
    .flatMap((project) => project.chunks.map((chunk) => ({ project, chunk })))
    .find((c) => c.chunk.id === state.paused);
  const card = (p: Project, library = false) => {
    const Icon =
      p.type === "뉴스"
        ? Newspaper
        : p.type === "드라마"
          ? Film
          : p.type === "회화"
            ? Coffee
            : BookOpen;
    return (
      <article className="card project-tile" key={p.id}>
        <div className="tile-top">
          <div
            className={
              "tile-icon " +
              (p.type === "드라마"
                ? "lavender"
                : p.type === "회화"
                  ? "green"
                  : "")
            }
          >
            <Icon size={23} />
          </div>
          <span className="pill">
            {p.type} · {p.level}
          </span>
          {library && (
            <button
              className={
                "icon-button save " +
                (state.saved.includes(p.id) ? "selected" : "")
              }
              aria-label={
                state.saved.includes(p.id) ? "저장 취소" : "콘텐츠 저장"
              }
              onClick={() =>
                setState((s) => ({ ...s, saved: selector(s.saved, p.id) }))
              }
            >
              <Bookmark size={19} />
            </button>
          )}
        </div>
        <button className="plain-title" onClick={() => openProject(p.id)}>
          {p.title}
        </button>
        <p>
          {p.source} · {p.topic}
        </p>
        <p>
          {minutesFor(p)}분 · 학습 {p.chunks.length}개
        </p>
        {library ? (
          <>
            <p>{[...new Set(p.chunks.map((c) => c.skill))].join(" · ")}</p>
            <div className="button-row">
              <Button
                variant="outline"
                onClick={() => {
                  const c = firstChunk(p);
                  addProject(p);
                  if (c && p.lang === lang) start({ project: p, chunk: c });
                  else openProject(p.id);
                }}
              >
                지금 공부하기
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  addProject(p);
                  setMessage("커리큘럼에 추가했어요.");
                }}
              >
                {state.active.includes(p.id) ? "추가됨" : "커리큘럼에 추가"}
              </Button>
            </div>
          </>
        ) : (
          <>
            {progress(projectProgress(p, state))}
            <div className="between">
              <small>{projectProgress(p, state)}% 완료</small>
              {link("프로젝트 보기", () => openProject(p.id))}
            </div>
          </>
        )}
      </article>
    );
  };
  return (
    <div className="app-shell">
      <aside className={menu ? "sidebar open" : "sidebar"}>
        <button className="brand" onClick={() => go("home")}>
          <span>
            <BookOpen size={21} />
          </span>
          2C2<span className="brand-dot">.</span>
        </button>
        <div className="sidebar-body">
          <div className="nav-title">워크스페이스</div>
          <nav aria-label="주 메뉴">
            {nav.map(([key, label, Icon]) => (
              <button
                key={key}
                className={page === key ? "nav-item current" : "nav-item"}
                onClick={() => go(key)}
              >
                <Icon size={19} />
                {label}
                {page === key && <span className="nav-marker" />}
              </button>
            ))}
          </nav>
          <div className="nav-title second">학습 도구</div>
          <nav aria-label="학습 도구">
            {utilities.map(([key, label, Icon]) => (
              <button
                key={key}
                className={page === key ? "nav-item current" : "nav-item"}
                onClick={() => go(key)}
              >
                <Icon size={19} />
                {label}
              </button>
            ))}
          </nav>
        </div>
        <div className="sidebar-bottom">
          <button className="sidebar-add" onClick={() => go("upload")}>
            <Plus size={17} /> 나의 자료 추가
          </button>
          <button className="profile-row" onClick={() => go("my")}>
            <span className="avatar">
              {auth?.user.email?.[0].toUpperCase() ?? "D"}
            </span>
            <span>
              <b>{auth?.user.email?.split("@")[0] ?? "데모 학습자"}</b>
              <small>{languages[lang]} 학습 중</small>
            </span>
            <ChevronRight size={16} />
          </button>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="crumb">
            <button
              className="icon-button mobile-menu"
              aria-label="메뉴"
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X size={22} /> : <Menu size={22} />}
            </button>
            <span className="desktop-crumb">나의 학습 공간</span>
            <ChevronRight size={13} className="desktop-crumb" />
            <strong>{titles[page]}</strong>
          </div>
          <div className="top-actions">
            <button className="demo-tag" onClick={() => go("auth")}>
              <i />
              {auth ? "계정 연결됨" : "Demo Mode"}
            </button>
            <button className="language" onClick={() => go("settings")}>
              {flags[lang]} <span>{languages[lang]}</span>
              <ChevronDown size={14} />
            </button>
          </div>
        </header>
        <main className={"main " + (page === "home" ? "home" : "")} id="main">
          {offline && (
            <div className="notice">
              오프라인 상태예요. 열어 둔 데모 학습을 이어갈 수 있어요.
            </div>
          )}
          {message && (
            <div className="notice" role="status">
              {message}
              <button
                className="icon-button"
                aria-label="메시지 닫기"
                onClick={() => setMessage("")}
              >
                <X size={16} />
              </button>
            </div>
          )}
          {page === "home" && (
            <>
              <section className="welcome between">
                <div>
                  <div className="date-label">
                    <CalendarDays size={15} />
                    {now
                      ? new Intl.DateTimeFormat("ko-KR", {
                          month: "long",
                          day: "numeric",
                          weekday: "long",
                          timeZone: "Asia/Seoul",
                        }).format(now)
                      : "오늘"}
                  </div>
                  <h1>
                    {greeting[lang]}
                    <span>.</span>
                  </h1>
                  <p>오늘도 조금씩 {languages[lang]}에 가까워져요.</p>
                </div>
                <div className="today">
                  <div>
                    <span className="today-icon">
                      <Clock3 size={19} />
                    </span>
                    <div>
                      <small>오늘의 학습</small>
                      <strong>
                        {todayMinutes}
                        <em> / {state.profile.daily}분</em>
                      </strong>
                    </div>
                  </div>
                  {progress((todayMinutes / state.profile.daily) * 100)}
                </div>
              </section>
              <section className="card time-card">
                <div className="section-heading">
                  <span className="section-icon">
                    <Clock3 size={21} />
                  </span>
                  <div>
                    <h2>지금, 시간이 얼마나 있나요?</h2>
                    <p>지금 가능한 시간에 맞춰 다음 학습을 골라드려요.</p>
                  </div>
                </div>
                <div className="time-grid">
                  {[
                    [3, "5분 미만"],
                    [5, "5분"],
                    [10, "10분"],
                    [15, "15분"],
                    [20, "20분"],
                    [30, "30분"],
                  ].map(([n, label]) => (
                    <button
                      key={n}
                      className={!customTime && minutes === n ? "selected" : ""}
                      aria-pressed={!customTime && minutes === n}
                      onClick={() => {
                        setCustomTime(false);
                        selectTime(Number(n));
                      }}
                    >
                      <Clock3 size={19} />
                      {label}
                    </button>
                  ))}
                  <button
                    className={customTime ? "selected" : ""}
                    aria-pressed={customTime}
                    onClick={() => setCustomTime(!customTime)}
                  >
                    <Plus size={20} />
                    직접 입력
                  </button>
                </div>
                {customTime && (
                  <label className="inline-label">
                    가용 시간 (분){" "}
                    <input
                      aria-label="가용 시간"
                      type="number"
                      min={1}
                      max={180}
                      value={minutes}
                      onChange={(e) => selectTime(Number(e.target.value))}
                    />
                  </label>
                )}
                <div className="environment">
                  <span>지금의 학습 환경</span>
                  <div className="chips">
                    {environments.map((name, i) => {
                      const Icon = environmentIcons[i];
                      return (
                        <button
                          key={name}
                          aria-pressed={state.environment === i}
                          className={state.environment === i ? "selected" : ""}
                          onClick={() => selectEnvironment(i)}
                        >
                          <Icon size={15} />
                          {name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>
              <section className="recommend-section">
                <div className="recommend-label">
                  <Sparkles size={17} /> 지금 나에게 맞는 학습{" "}
                  <span>{auth ? "개인화 추천" : "데모 추천"}</span>
                </div>
                {rec ? (
                  <div className="recommend-card">
                    <div className="recommend-content">
                      <div className="badges">
                        <span>{rec.skill}</span>
                        <span>
                          <Clock3 size={14} />
                          {rec.minutes}분
                        </span>
                      </div>
                      <h2>{rec.title}</h2>
                      <p>{rec.description}</p>
                      <div className="recommend-reason">
                        <Sparkles size={15} />
                        {rec.reason}
                      </div>
                      <div className="button-row">
                        <Button
                          onClick={() => {
                            if (reviewFirst) {
                              log("recommendation_accepted", "review");
                              setReview(due[0].id);
                              setRevealed(false);
                              go("words");
                            } else if (chosen) start(chosen, true);
                          }}
                        >
                          <Play size={17} fill="currentColor" /> 지금 공부하기
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={() => {
                            setAlt(alt + 1);
                            log("recommendation_skipped", rec.title);
                          }}
                        >
                          <RotateCcw size={15} /> 다른 학습 추천
                        </Button>
                      </div>
                    </div>
                    <div className="recommend-art" aria-hidden="true">
                      <div className="art-orbit orbit-one" />
                      <div className="art-orbit orbit-two" />
                      <div className="art-sheet sheet-back" />
                      <div className="art-sheet sheet-front">
                        <span>Aa</span>
                        <i />
                        <i />
                        <i />
                      </div>
                      <div className="art-sparkle">✦</div>
                      <div className="art-star">✦</div>
                      <span className="art-caption">
                        <BookOpen size={14} />
                        {rec.project}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="card">
                    <h2>지금 조건에 맞는 학습이 없어요.</h2>
                    <p>시간을 조금 늘리거나 환경을 바꿔 보세요.</p>
                    {link("라이브러리 둘러보기", () => go("library"))}
                  </div>
                )}
              </section>
              <div className="lower-heading between">
                <h2>나의 학습 프로젝트</h2>
                {link("커리큘럼 보기", () => go("curriculum"))}
              </div>
              <div className="grid-two">
                {primary && card(primary)}
                <article className="card week-card">
                  <div className="tile-icon green">
                    <ChartNoAxesCombined size={22} />
                  </div>
                  <h3>이번 주의 작은 시작</h3>
                  <p>
                    누적 학습 <b>{weekMinutes}분</b> · 오늘 완료{" "}
                    <b>{today.length}개</b>
                  </p>
                  {resume ? (
                    <Button variant="outline" onClick={() => start(resume)}>
                      이어서 공부하기 · {resume.chunk.title}
                    </Button>
                  ) : (
                    link("성장 기록 보기", () => go("growth"))
                  )}
                </article>
              </div>
            </>
          )}
          {page === "landing" && (
            <>
              <div className="landing-hero">
                <span className="eyebrow">
                  <BookOpen size={17} /> 2C2 언어 학습
                </span>
                <h1>
                  공부는 제대로,
                  <br />
                  <span>시작은 가볍게.</span>
                </h1>
                <p>
                  뉴스도, 드라마도, 문법도, 회화도.
                  <br />
                  당신이 하고 싶었던 언어 공부를 오늘의 자투리 시간 속에
                  담아보세요.
                </p>
                <Button onClick={() => go("auth")}>
                  나의 언어 공부 시작하기
                </Button>
              </div>
              <div className="grid-two">
                <section className="card">
                  <h2>한 번에 잡아 두려던 120분</h2>
                  {[
                    "단어 암기 20분",
                    "문법 공부 30분",
                    "뉴스 청취 20분",
                    "드라마 학습 40분",
                    "작문 및 회화 10분",
                  ].map((x) => (
                    <p key={x}>{x}</p>
                  ))}
                </section>
                <section className="card">
                  <h2>일상에 담은 학습 50분</h2>
                  {[
                    "등교 중 5분 · 단어 복습",
                    "수업 시작 전 5분 · 뉴스 한 문단",
                    "점심 후 10분 · 문법 개념",
                    "공강 15분 · 드라마 한 장면",
                    "귀가 중 10분 · 뉴스 청취",
                    "자기 전 5분 · 표현 응용",
                  ].map((x) => (
                    <p key={x}>{x}</p>
                  ))}
                </section>
              </div>
              <p className="muted">
                시작을 미뤘던 공부도 하루의 빈틈에서 한 단계씩 이어갈 수 있어요.
              </p>
            </>
          )}
          {page === "auth" && (
            <section className="card narrow">
              {heading(
                register ? "학습 시작하기" : "다시 오신 것을 환영해요",
                supabase
                  ? "이메일로 학습 공간에 접속하세요."
                  : "Demo Mode에서는 이 브라우저에 학습 기록을 저장해요.",
              )}
              {supabase && (
                <form className="stack" onSubmit={authenticate}>
                  <label>
                    이메일
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </label>
                  <label>
                    비밀번호
                    <input
                      type="password"
                      minLength={6}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </label>
                  <Button type="submit" disabled={busy}>
                    {register ? "회원가입" : "로그인"}
                  </Button>
                  <button
                    type="button"
                    className="quiet"
                    onClick={() => setRegister(!register)}
                  >
                    {register ? "이미 계정이 있어요" : "새 계정 만들기"}
                  </button>
                </form>
              )}
              <button
                className={supabase ? "secondary" : "primary"}
                onClick={() => beginOnboarding(true)}
              >
                데모로 나의 학습 계획 만들기
              </button>
              {link("2C2 소개 보기", () => go("landing"))}
            </section>
          )}
          {page === "onboarding" && (
            <section className="card narrow">
              <div className="between">
                <span className="eyebrow">학습 계획 설정</span>
                <span className="muted">{step + 1} / 7 단계</span>
              </div>
              {progress(((step + 1) / 7) * 100)}
              {heading(
                [
                  "어떤 언어를 공부할까요?",
                  "현재 수준을 알려주세요",
                  "무엇을 이루고 싶나요?",
                  "어떤 콘텐츠에 관심 있나요?",
                  "어떻게 공부하고 싶나요?",
                  "일상에 공부를 더해 볼까요?",
                  "나의 학습 계획을 확인하세요",
                ][step],
                [
                  "원하는 언어를 하나 고르세요.",
                  "잘 모르겠다면 짧은 진단을 시작하세요.",
                  "여러 목표를 선택할 수 있어요.",
                  "관심 있는 주제를 골라 주세요.",
                  "다른 영역도 함께 연습할 수 있도록 구성해요.",
                  "하루 전체의 자투리 시간을 생각해 보세요.",
                  "이 계획은 커리큘럼에서 다시 수정할 수 있어요.",
                ][step],
              )}
              {step === 0 &&
                chips(
                  Object.values(languages),
                  [languages[profile.lang]],
                  (v) =>
                    setProfile({
                      ...profile,
                      lang: (Object.keys(languages) as Lang[]).find(
                        (k) => languages[k] === v,
                      )!,
                    }),
                )}
              {step === 1 && (
                <>
                  {chips(
                    [
                      "완전 초보",
                      "A1",
                      "A2",
                      "B1",
                      "B2",
                      "C1",
                      "C2",
                      "잘 모르겠어요",
                    ],
                    [profile.level],
                    (v) => {
                      setProfile({ ...profile, level: v });
                      setDiagnose(v === "잘 모르겠어요");
                    },
                  )}
                  {diagnose && (
                    <div className="soft stack">
                      <p>
                        학습용 간이 진단이에요. 공식 CEFR 인증 시험이 아닙니다.
                      </p>
                      {(() => {
                        const tests: Record<
                          Lang,
                          [string, string, string, string]
                        > = {
                          fr: [
                            "Bonjour",
                            "Je ___ étudiant.",
                            "suis",
                            "Je vais à la gare.",
                          ],
                          en: [
                            "Hello",
                            "I ___ a student.",
                            "am",
                            "I am going to the station.",
                          ],
                          ja: [
                            "こんにちは",
                            "私 ___ 学生です。",
                            "は",
                            "駅に行きます。",
                          ],
                          es: [
                            "Hola",
                            "Yo ___ estudiante.",
                            "soy",
                            "Voy a la estación.",
                          ],
                        };
                        const [hello, prompt, grammar, reading] =
                          tests[profile.lang];
                        return (
                          <>
                            {[
                              "어휘 · " + hello + "의 뜻",
                              "문법 · " + prompt,
                              "독해 · " + reading + "의 목적지",
                              "듣기 · 인사말 받아쓰기",
                            ].map((question, i) => (
                              <label key={question}>
                                {question}
                                {i === 3 && playButton(hello, profile.lang)}
                                <input
                                  value={diagnostic[i] ?? ""}
                                  onChange={(e) =>
                                    setDiagnostic((a) => {
                                      const next = [...a];
                                      next[i] = e.target.value;
                                      return next;
                                    })
                                  }
                                />
                              </label>
                            ))}
                            <Button
                              variant="outline"
                              disabled={diagnostic.filter(Boolean).length < 4}
                              onClick={() => {
                                const score =
                                  Number(/안녕/.test(diagnostic[0])) +
                                  Number(diagnostic[1].trim() === grammar) +
                                  Number(/역/.test(diagnostic[2])) +
                                  Number(
                                    diagnostic[3].trim().toLowerCase() ===
                                      hello.toLowerCase(),
                                  );
                                setProfile({
                                  ...profile,
                                  level:
                                    score === 4
                                      ? "B1"
                                      : score >= 2
                                        ? "A2"
                                        : "A1",
                                });
                                setDiagnose(false);
                              }}
                            >
                              추천 수준 확인
                            </Button>
                          </>
                        );
                      })()}
                    </div>
                  )}
                </>
              )}
              {step === 2 && (
                <>
                  {chips(goals, profile.goals, (v) =>
                    setProfile({
                      ...profile,
                      goals: selector(profile.goals, v),
                    }),
                  )}
                  <label>
                    직접 목표 입력
                    <input
                      value={
                        profile.goals.find((g) => !goals.includes(g)) ?? ""
                      }
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          goals: [
                            ...profile.goals.filter((g) => goals.includes(g)),
                            ...(e.target.value ? [e.target.value] : []),
                          ],
                        })
                      }
                    />
                  </label>
                </>
              )}
              {step === 3 &&
                chips(topics, profile.topics, (v) =>
                  setProfile({
                    ...profile,
                    topics: selector(profile.topics, v),
                  }),
                )}
              {step === 4 &&
                chips(methods, [profile.method], (v) =>
                  setProfile({ ...profile, method: v }),
                )}
              {step === 5 && (
                <div className="stack">
                  {chips(
                    ["15분", "30분", "45분", "60분"],
                    [profile.daily + "분"],
                    (v) => setProfile({ ...profile, daily: parseInt(v) }),
                  )}
                  <label>
                    하루 목표 직접 입력 (분)
                    <input
                      type="number"
                      min={1}
                      max={180}
                      value={profile.daily}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          daily: Math.max(
                            1,
                            Math.min(180, Number(e.target.value)),
                          ),
                        })
                      }
                    />
                  </label>
                  <div>자투리 시간이 생기는 상황</div>
                  {chips(patterns, profile.patterns, (v) =>
                    setProfile({
                      ...profile,
                      patterns: selector(profile.patterns, v),
                    }),
                  )}
                  <div>평소 학습 환경</div>
                  {chips(
                    environments,
                    [environments[profile.environment]],
                    (v) =>
                      setProfile({
                        ...profile,
                        environment: environments.indexOf(v),
                      }),
                  )}
                </div>
              )}
              {step === 6 && (
                <div className="soft stack">
                  <strong>
                    {flags[profile.lang]} {languages[profile.lang]} ·{" "}
                    {profile.level} · 하루 {profile.daily}분
                  </strong>
                  <p>
                    {profile.goals.join(" · ") || "기초부터 균형 있게 공부하기"}
                  </p>
                  <p>
                    {profile.method} · {profile.topics.join(", ") || "일상생활"}
                  </p>
                  <p>
                    3~10분 학습으로 표현을 익히고, 관련 독해와 응용으로
                    이어가요.
                  </p>
                </div>
              )}
              <div className="between wizard-buttons">
                <Button
                  variant="outline"
                  onClick={() => (step ? setStep(step - 1) : go("home"))}
                >
                  <ChevronLeft size={17} />
                  이전
                </Button>
                <Button
                  disabled={busy || (step === 1 && diagnose)}
                  onClick={() =>
                    step < 6 ? setStep(step + 1) : void savePlan()
                  }
                >
                  {step === 6
                    ? busy
                      ? "계획 생성 중…"
                      : "커리큘럼 생성"
                    : "다음"}
                </Button>
              </div>
            </section>
          )}
          {page === "curriculum" && (
            <>
              {heading(
                "나의 학습 커리큘럼",
                "지금의 작은 학습이 어떤 목표로 이어지는지 확인하세요.",
              )}
              <section className="card curriculum-banner">
                <div className="eyebrow">
                  <Globe2 size={17} /> 장기 목표
                </div>
                <h2>
                  {state.profile.goals.join(" · ") ||
                    "기초 역량을 체계적으로 쌓기"}
                </h2>
                <p>
                  {flags[lang]} {languages[lang]} · {state.profile.level} · 하루{" "}
                  {state.profile.daily}분
                </p>
                {state.aiPlan && <p>{state.aiPlan.summary}</p>}
                <Button variant="outline" onClick={() => beginOnboarding()}>
                  목표와 학습 계획 수정
                </Button>
              </section>
              <div className="lower-heading">
                <h2>16주 로드맵</h2>
                <p>
                  학습 기간은 진행을 돕는 기준이며 특정 수준 도달을 보장하지
                  않아요.
                </p>
              </div>
              <div className="roadmap">
                {(
                  state.aiPlan?.months ?? [
                    "기초 역량 보완",
                    "실제 콘텐츠 이해",
                    "표현 및 응용 능력 강화",
                    "종합 학습 및 역량 점검",
                  ]
                ).map((item, i) => (
                  <article className="card" key={i}>
                    <span className="pill">
                      {i * 4 + 1}~{i * 4 + 4}주
                    </span>
                    <h3>{item}</h3>
                    <p>
                      {state.aiPlan?.weeks[i] ??
                        [
                          "핵심 어휘와 문장 구조",
                          "뉴스 문단 및 듣기",
                          "요약과 의견 표현",
                          "복습과 종합 적용",
                        ][i % 4]}
                    </p>
                  </article>
                ))}
              </div>
              <div className="lower-heading between">
                <h2>진행 중인 프로젝트</h2>
                {link("콘텐츠 추가", () => go("library"))}
              </div>
              <div className="grid-two">
                {activeProjects.map((p) => card(p))}
              </div>
            </>
          )}
          {page === "project" && detail && (
            <>
              {heading(detail.title, detail.goal)}
              <article className="card stack">
                <div className="between">
                  <div>
                    <span className="pill">
                      {detail.type} · {detail.level}
                    </span>
                    <p>
                      {detail.source} · 예상 {minutesFor(detail)}분
                    </p>
                  </div>
                  {detail.url && (
                    <a
                      className="secondary"
                      target="_blank"
                      rel="noreferrer"
                      href={detail.url}
                    >
                      원문 열기 <ExternalLink size={15} />
                    </a>
                  )}
                </div>
                {progress(projectProgress(detail, state))}
                <small>{projectProgress(detail, state)}% 완료</small>
                <div className="button-row">
                  <Button
                    variant="outline"
                    onClick={() => {
                      addProject(detail);
                      setMessage("커리큘럼에 추가했어요.");
                    }}
                  >
                    커리큘럼에 추가
                  </Button>
                  {activeProjects.some((p) => p.id === detail.id) && (
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setState((s) => ({
                          ...s,
                          active: s.active.filter((id) => id !== detail.id),
                          excluded: [...(s.excluded ?? []), detail.id],
                        }));
                        go("curriculum");
                      }}
                    >
                      커리큘럼에서 제거
                    </Button>
                  )}
                </div>
              </article>
              <div className="lower-heading">
                <h2>학습 순서와 연결</h2>
              </div>
              <div className="stack">
                {detail.chunks.map((c) => {
                  const done = sessions.some((s) => s.id === c.id);
                  const blocked = c.requires.some(
                    (id) => !sessions.some((s) => s.id === id),
                  );
                  return (
                    <article key={c.id} className="card list-row">
                      <div className="tile-icon">
                        {done ? (
                          <CircleCheck size={20} />
                        ) : (
                          <BookOpen size={20} />
                        )}
                      </div>
                      <div>
                        <h3>{c.title}</h3>
                        <p>
                          {c.skill} · {c.minutes}분 ·{" "}
                          {blocked
                            ? "먼저 " +
                              c.requires
                                .map(
                                  (id) =>
                                    detail.chunks.find((s) => s.id === id)
                                      ?.title,
                                )
                                .join(", ")
                            : environments[c.environment]}
                          {c.id.endsWith("-deep") ? " · 선택 심화 학습" : ""}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        disabled={
                          blocked || done || c.environment > state.environment
                        }
                        onClick={() => start({ project: detail, chunk: c })}
                      >
                        {done
                          ? "완료"
                          : blocked
                            ? "선행 학습 필요"
                            : c.environment > state.environment
                              ? "환경 변경 필요"
                              : "학습하기"}
                      </Button>
                    </article>
                  );
                })}
              </div>
              {state.words.some((w) => w.source === detail.title) && (
                <section className="card">
                  <h3>저장한 표현</h3>
                  <p>
                    {state.words
                      .filter((w) => w.source === detail.title)
                      .map((w) => w.term)
                      .join(" · ")}
                  </p>
                </section>
              )}
            </>
          )}
          {page === "learn" && target && activity && (
            <>
              {heading(
                target.chunk.title,
                target.project.title +
                  " · 예상 " +
                  target.chunk.minutes +
                  "분 · " +
                  target.chunk.skill,
              )}
              <div className="study-layout">
                <section className="card study-card stack">
                  <div className="between">
                    <span className="pill">
                      활동 {position + 1} / {target.chunk.activities.length}
                    </span>
                    <Button
                      variant="ghost"
                      onClick={() =>
                        paused
                          ? (setPaused(false),
                            setStarted(timestamp()),
                            log("learning_resumed", target.chunk.id))
                          : pause(false)
                      }
                    >
                      {paused ? <Play size={16} /> : <Pause size={16} />}{" "}
                      {paused ? "재개" : "일시정지"}
                    </Button>
                  </div>
                  {progress((position / target.chunk.activities.length) * 100)}
                  {paused ? (
                    <div className="soft">
                      <h2>잠시 쉬어가요.</h2>
                      <p>현재 위치를 저장했어요.</p>
                    </div>
                  ) : (
                    <>
                      <div>
                        <h3>{activity.title}</h3>
                        <p className="muted">
                          학습 목표 · {target.project.goal}
                        </p>
                      </div>
                      {(target.chunk.skill !== "듣기" || visible) && (
                        <div
                          className="foreign"
                          lang={target.project.lang}
                          onDoubleClick={() => setVisible(true)}
                        >
                          {activity.text}
                        </div>
                      )}
                      {readingWords.length > 0 && (
                        <>
                          <div className="chips">
                            {readingWords.map(([word, meaning]) => (
                              <button
                                key={word}
                                className={
                                  lookup.startsWith(word + " · ")
                                    ? "selected"
                                    : ""
                                }
                                onClick={() =>
                                  setLookup(word + " · " + meaning)
                                }
                              >
                                {word}
                              </button>
                            ))}
                          </div>
                          {lookup && (
                            <div className="soft" role="status">
                              {lookup}
                            </div>
                          )}
                        </>
                      )}
                      {activity.audio && target.chunk.skill !== "어휘" && (
                        <div className="button-row">
                          {playButton(activity.text, target.project.lang)}
                          <label>
                            재생 속도{" "}
                            <select
                              value={speed}
                              onChange={(e) => {
                                stopAudio();
                                setSpeed(Number(e.target.value));
                              }}
                            >
                              {[0.75, 1, 1.25, 1.5].map((x) => (
                                <option key={x} value={x}>
                                  {x}×
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="check">
                            <input
                              type="checkbox"
                              checked={repeat}
                              onChange={(e) => {
                                stopAudio();
                                setRepeat(e.target.checked);
                              }}
                            />
                            구간 반복
                          </label>
                          <small>브라우저 합성 음성</small>
                        </div>
                      )}
                      <div className="button-row">
                        <Button
                          variant="outline"
                          onClick={() => setVisible(!visible)}
                        >
                          {visible
                            ? "설명 숨기기"
                            : target.chunk.skill === "듣기"
                              ? "스크립트 보기"
                              : target.chunk.skill === "어휘"
                                ? "뜻 확인하기"
                                : "번역·해설 보기"}
                        </Button>
                        {activity.word && (
                          <>
                            {playButton(activity.word, target.project.lang)}
                            <Button
                              variant="ghost"
                              onClick={() => addWord(activity, target.project)}
                            >
                              <Bookmark size={16} />
                              {state.words.some(
                                (w) =>
                                  w.id === target.project.id + activity.word,
                              )
                                ? "단어장에 저장됨"
                                : "단어장 저장"}
                            </Button>
                          </>
                        )}
                      </div>
                      {visible && <div className="soft">{activity.note}</div>}
                      {(activity.prompt || activity.word) && (
                        <label>
                          {activity.prompt ??
                            "뜻을 떠올리거나 이 표현으로 문장을 적어 보세요."}
                          <textarea
                            rows={3}
                            value={answer}
                            onChange={(e) => setAnswer(e.target.value)}
                          />
                        </label>
                      )}
                      {!!answer.trim() && (
                        <div className="button-row">
                          <Button
                            variant="outline"
                            disabled={busy}
                            onClick={() => void checkAnswer()}
                          >
                            {busy ? "피드백을 받는 중…" : "답변 확인"}
                          </Button>
                        </div>
                      )}
                      {target.chunk.skill === "말하기" && (
                        <Button variant="outline" onClick={voiceInput}>
                          <Mic size={16} /> 음성 입력
                        </Button>
                      )}
                      {feedback && (
                        <div className="soft feedback" role="status">
                          {feedback}
                          {target.chunk.skill === "말하기" &&
                            playButton(
                              feedback.split("\n").at(-1) ?? "",
                              target.project.lang,
                            )}
                        </div>
                      )}
                      <div className="between wizard-buttons">
                        <Button
                          variant="outline"
                          disabled={!position}
                          onClick={() => {
                            stopAudio();
                            setState((s) => ({
                              ...s,
                              positions: {
                                ...s.positions,
                                [target.chunk.id]: position - 1,
                              },
                            }));
                            setAnswer("");
                            setVisible(false);
                            setFeedback("");
                          }}
                        >
                          이전 활동
                        </Button>
                        <Button onClick={advance}>
                          {position + 1 === target.chunk.activities.length
                            ? "학습 완료"
                            : limit === position + 1
                              ? "이 활동을 마치고 저장"
                              : "다음 활동"}
                        </Button>
                      </div>
                    </>
                  )}
                </section>
                <aside className="card study-side stack">
                  <span className="section-icon">
                    <Clock3 size={21} />
                  </span>
                  <h3>시간이 바뀌었나요?</h3>
                  <Button
                    variant="outline"
                    onClick={() => setReschedule(!reschedule)}
                  >
                    남은 시간이 줄었어요
                  </Button>
                  {reschedule && (
                    <>
                      <div className="chips">
                        {[1, 3, 5, 10].map((n) => (
                          <button
                            key={n}
                            className={remaining === n ? "selected" : ""}
                            onClick={() => setRemaining(n)}
                          >
                            {n}분
                          </button>
                        ))}
                      </div>
                      <label>
                        직접 입력 (분)
                        <input
                          type="number"
                          min={1}
                          max={60}
                          value={remaining}
                          onChange={(e) =>
                            setRemaining(
                              Math.max(1, Math.min(60, Number(e.target.value))),
                            )
                          }
                        />
                      </label>
                      <Button
                        onClick={() => {
                          const end = replan(target.chunk, position, remaining);
                          setLimit(end);
                          log("learning_rescheduled", {
                            remaining,
                            position,
                            end,
                          });
                          setMessage(
                            `지금은 활동 ${position + 1}~${end}을 진행해요. 남은 활동은 다음에 이어서 할 수 있어요.`,
                          );
                          setReschedule(false);
                        }}
                      >
                        남은 활동 나누기
                      </Button>
                    </>
                  )}
                  <Button variant="ghost" onClick={() => pause(true)}>
                    나중에 이어서 하기
                  </Button>
                  {target.project.url && (
                    <a
                      href={target.project.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      원문 보기
                    </a>
                  )}
                </aside>
              </div>
            </>
          )}
          {page === "finish" && target && (
            <motion.section
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="card narrow finish"
            >
              <span className="finish-icon">
                <CircleCheck size={36} />
              </span>
              <h1>
                {sessions.find((s) => s.id === target.chunk.id)?.minutes ?? 1}
                분의 공부가 쌓였어요.
              </h1>
              <p>{target.chunk.title} 학습을 완료했어요.</p>
              <div className="soft stack">
                <strong>
                  {target.project.title} ·{" "}
                  {projectProgress(target.project, state)}% 완료
                </strong>
                {progress(projectProgress(target.project, state))}
                <span>
                  오늘의 누적 학습 · {todayMinutes} / {state.profile.daily}분
                </span>
                {firstChunk(target.project) && (
                  <p>
                    다음 학습 · {firstChunk(target.project)?.title} (
                    {firstChunk(target.project)?.minutes}분)
                  </p>
                )}
              </div>
              {survey && (
                <div className="stack">
                  <p>오늘 공부를 시작하는 것이 얼마나 부담스러웠나요?</p>
                  <div className="chips">
                    {[1, 2, 3, 4, 5].map((x) => (
                      <button
                        key={x}
                        onClick={() => {
                          log("perceived_burden_submitted", x);
                          setSurvey(false);
                        }}
                      >
                        {x}
                      </button>
                    ))}
                  </div>
                  <small>
                    1점 전혀 부담스럽지 않았음 · 5점 매우 부담스러웠음
                  </small>
                </div>
              )}
              <div className="button-row">
                <Button onClick={() => go("home")}>오늘은 여기까지</Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    const next = firstChunk(target.project);
                    if (next) start({ project: target.project, chunk: next });
                    else go("home");
                  }}
                >
                  조금 더 공부하기
                </Button>
                <Button variant="ghost" onClick={() => go("home")}>
                  나중에 이어서 하기
                </Button>
              </div>
            </motion.section>
          )}
          {page === "library" && (
            <>
              {heading(
                "콘텐츠 라이브러리",
                "관심 있는 자료를 찾고 나의 학습 프로젝트로 가져오세요.",
              )}
              <section className="card stack">
                <label className="search">
                  <Search size={19} />
                  <input
                    placeholder="콘텐츠 검색"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </label>
                {chips(
                  [
                    "전체",
                    "뉴스",
                    "드라마",
                    "영화",
                    "팟캐스트",
                    "인터뷰",
                    "문학",
                    "유튜브",
                    "문법",
                    "어휘",
                    "회화",
                    "나의 자료",
                  ],
                  [type],
                  setType,
                )}
                <div className="filters">
                  <label>
                    언어
                    <select
                      value={libraryLang ?? lang}
                      onChange={(e) => {
                        setLibraryLang(e.target.value as Lang);
                        setTopic("전체");
                      }}
                    >
                      {Object.entries(languages).map(([key, value]) => (
                        <option key={key} value={key}>
                          {value}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    난이도
                    <select
                      value={level}
                      onChange={(e) => setLevel(e.target.value)}
                    >
                      {[
                        "전체",
                        "완전 초보",
                        "A1",
                        "A2",
                        "B1",
                        "B2",
                        "C1",
                        "C2",
                      ].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    주제
                    <select
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                    >
                      {[
                        "전체",
                        ...new Set(libraryItems.map((p) => p.topic)),
                      ].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    예상 시간
                    <select
                      value={maxTime}
                      onChange={(e) => setMaxTime(Number(e.target.value))}
                    >
                      <option value={0}>전체</option>
                      {[20, 40, 60, 90].map((n) => (
                        <option key={n} value={n}>
                          {n}분 이내
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    학습 영역
                    <select
                      value={skillFilter}
                      onChange={(e) => setSkillFilter(e.target.value)}
                    >
                      {["전체", ...skills].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={savedFilter}
                      onChange={(e) => setSavedFilter(e.target.checked)}
                    />
                    저장한 자료
                  </label>
                </div>
              </section>
              <div className="grid-two">
                {libraryItems
                  .filter(
                    (p) =>
                      (type === "전체" || p.type === type) &&
                      (level === "전체" || p.level === level) &&
                      (topic === "전체" || p.topic === topic) &&
                      (!maxTime || minutesFor(p) <= maxTime) &&
                      (skillFilter === "전체" ||
                        p.chunks.some((c) => c.skill === skillFilter)) &&
                      (!savedFilter || state.saved.includes(p.id)) &&
                      (p.title + p.topic + p.source)
                        .toLowerCase()
                        .includes(search.toLowerCase()),
                  )
                  .map((p) => card(p, true))}
              </div>
              {!libraryItems.some(
                (p) =>
                  (type === "전체" || p.type === type) &&
                  (level === "전체" || p.level === level) &&
                  (topic === "전체" || p.topic === topic) &&
                  (!maxTime || minutesFor(p) <= maxTime) &&
                  (skillFilter === "전체" ||
                    p.chunks.some((c) => c.skill === skillFilter)) &&
                  (!savedFilter || state.saved.includes(p.id)) &&
                  (p.title + p.topic + p.source)
                    .toLowerCase()
                    .includes(search.toLowerCase()),
              ) && (
                <section className="card">
                  <p>
                    조건에 맞는 콘텐츠가 없어요. 필터를 바꾸거나 나의 자료를
                    추가해 보세요.
                  </p>
                  <Button variant="outline" onClick={() => go("upload")}>
                    나의 자료 추가
                  </Button>
                </section>
              )}
            </>
          )}
          {page === "upload" && (
            <section className="card narrow">
              {heading(
                "나의 자료 추가",
                "읽고 싶었던 글이나 대사를 작은 학습 단위로 나눠 보세요.",
              )}
              {chips(
                [
                  "텍스트",
                  "뉴스 URL",
                  "유튜브 URL",
                  "파일",
                  "단어장",
                  "문법 자료",
                ],
                [mode],
                setMode,
              )}
              <div className="stack">
                <label>
                  자료 제목
                  <input
                    value={materialTitle}
                    onChange={(e) => setMaterialTitle(e.target.value)}
                    placeholder="선택 입력"
                  />
                </label>
                {mode.includes("URL") && (
                  <label>
                    출처 URL
                    <input
                      type="url"
                      value={sourceUrl}
                      onChange={(e) => setSourceUrl(e.target.value)}
                      placeholder="https://…"
                    />
                    <small>
                      본문이나 자막을 아래에 붙여 넣으면 원문 링크도 함께
                      보관해요.
                    </small>
                  </label>
                )}
                {mode === "파일" && (
                  <label className="upload">
                    <Upload size={22} /> PDF, TXT, SRT, VTT, 오디오 파일
                    <input
                      type="file"
                      accept=".pdf,.txt,.srt,.vtt,.mp3,.m4a,.wav,.webm,.mp4"
                      onChange={(e) => void readFile(e.target.files?.[0])}
                    />
                  </label>
                )}
                <label>
                  본문 또는 자막
                  <textarea
                    rows={8}
                    maxLength={16000}
                    value={material}
                    placeholder="학습에 사용할 수 있는 원문을 붙여 넣으세요."
                    onChange={(e) => setMaterial(e.target.value)}
                  />
                </label>
                <div className="button-row">
                  <Button disabled={busy} onClick={() => void analyze()}>
                    <Sparkles size={17} />
                    {busy ? "자료 처리 중…" : "자료 분석 및 학습 나누기"}
                  </Button>
                  {mode.includes("URL") && (
                    <Button
                      variant="outline"
                      disabled={!sourceUrl.trim()}
                      onClick={() => {
                        try {
                          const url = new URL(sourceUrl);
                          if (!["http:", "https:"].includes(url.protocol))
                            throw Error();
                          const p = buildProject(
                            crypto.randomUUID(),
                            materialTitle || url.hostname,
                            "나의 자료",
                            "나의 자료",
                            lang,
                            state.profile.level,
                            "",
                            "사용자가 제공한 링크",
                            url.href,
                          );
                          setState((s) =>
                            event(
                              {
                                ...s,
                                custom: [...s.custom, p],
                                active: [...s.active, p.id],
                              },
                              "custom_content_uploaded",
                              { type: "link" },
                            ),
                          );
                          openProject(p.id);
                        } catch {
                          setMessage(
                            "올바른 http 또는 https 주소를 입력해 주세요.",
                          );
                        }
                      }}
                    >
                      링크만 저장
                    </Button>
                  )}
                </div>
              </div>
            </section>
          )}
          {page === "analysis" && analysis && (
            <>
              {heading("자료 분석 결과", analysis.origin)}
              <section className="card stack">
                <div>
                  <span className="pill">
                    {analysis.project.level} ·{" "}
                    {languages[analysis.project.lang]} ·{" "}
                    {minutesFor(analysis.project)}분
                  </span>
                  <h2>{analysis.project.title}</h2>
                  <p>{analysis.summary}</p>
                </div>
                <div className="soft">
                  <strong>주요 표현</strong>
                  <p>
                    {analysis.terms.join(" · ") || "원문에서 직접 찾아보세요."}
                  </p>
                  {analysis.grammar.length > 0 && (
                    <p>주요 문법 · {analysis.grammar.join(" · ")}</p>
                  )}
                </div>
                <p>
                  학습 영역 ·{" "}
                  {[
                    ...new Set(analysis.project.chunks.map((c) => c.skill)),
                  ].join(" · ")}
                </p>
                {analysis.project.chunks.map((c) => (
                  <div className="between divided" key={c.id}>
                    <strong>{c.title}</strong>
                    <small>
                      {c.skill} · {c.minutes}분
                    </small>
                  </div>
                ))}
                <Button
                  onClick={() => {
                    const p = analysis.project;
                    setState((s) => ({
                      ...s,
                      custom: s.custom.some((x) => x.id === p.id)
                        ? s.custom
                        : [...s.custom, p],
                      active: s.active.includes(p.id)
                        ? s.active
                        : [...s.active, p.id],
                    }));
                    openProject(p.id);
                  }}
                >
                  내 커리큘럼에 추가
                </Button>
              </section>
            </>
          )}
          {page === "growth" && (
            <>
              {heading(
                "성장 기록",
                "짧게 나눈 공부가 얼마나 쌓였는지 살펴보세요.",
              )}
              <div className="stat-grid">
                {[
                  ["오늘", todayMinutes + "분"],
                  ["최근 7일", weekMinutes + "분"],
                  [
                    "총 학습",
                    sessions.reduce((n, s) => n + s.minutes, 0) + "분",
                  ],
                  ["완료한 학습", sessions.length + "개"],
                  [
                    "완료 프로젝트",
                    [...catalog, ...state.custom].filter(
                      (p) => projectProgress(p, state) === 100,
                    ).length + "개",
                  ],
                  ["저장 표현", state.words.length + "개"],
                ].map(([name, value]) => (
                  <div key={name} className="card stat">
                    <p>{name}</p>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
              <section className="card chart">
                <h2>최근 7일 학습 시간</h2>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={week}>
                    <XAxis dataKey="day" />
                    <YAxis allowDecimals={false} />
                    <Tooltip formatter={(v) => [v + "분", "학습 시간"]} />
                    <Bar
                      dataKey="minutes"
                      fill="#3864BA"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </section>
              <section className="card stack">
                <h2>학습 영역</h2>
                {skills.map((skill, i) => {
                  const mins = sessions
                    .filter((s) => s.skill === skill)
                    .reduce((n, s) => n + s.minutes, 0);
                  return (
                    <div key={skill} className="skill-row">
                      <span>{skill}</span>
                      {progress(
                        (mins /
                          Math.max(
                            1,
                            sessions.reduce((n, s) => n + s.minutes, 0),
                          )) *
                          100,
                      )}
                      <small>{mins}분</small>
                      <label aria-label={skill + " 권장 비중"}>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={
                            state.weights?.[i] ??
                            (state.profile.method.startsWith(skill) ? 25 : 15)
                          }
                          onChange={(e) => {
                            const n = Math.min(
                              100,
                              Math.max(1, Number(e.target.value)),
                            );
                            setState((s) => {
                              const weights = s.weights ?? skills.map(() => 15);
                              return {
                                ...s,
                                weights: weights.map((w, j) =>
                                  j === i ? n : w,
                                ),
                              };
                            });
                          }}
                        />
                      </label>
                    </div>
                  );
                })}
                <small>
                  오른쪽 입력값으로 영역별 추천 가중치를 조정할 수 있어요.
                </small>
                <p>
                  {skills
                    .filter(
                      (skill) =>
                        !sessions.some(
                          (s) =>
                            s.skill === skill &&
                            now - Date.parse(s.date) < 7 * 86400000,
                        ),
                    )
                    .join(" · ") || "모든 영역"}{" "}
                  · 최근 7일 학습 분포를 다음 추천에 반영해요.
                </p>
              </section>
              <section className="card stack">
                <h2>완료한 학습</h2>
                {sessions.length ? (
                  [...sessions].reverse().map((s) => (
                    <div className="between divided" key={s.id}>
                      <div>
                        <strong>{s.title}</strong>
                        <p>
                          {s.skill} · {dateKey(s.date)}
                        </p>
                      </div>
                      <span>{s.minutes}분</span>
                    </div>
                  ))
                ) : (
                  <p>첫 학습을 완료하면 여기에 기록됩니다.</p>
                )}
                <small>
                  학습량과 완료 활동을 기록합니다. 언어 수준 평가는 별도의
                  진단으로 확인하세요.
                </small>
              </section>
            </>
          )}
          {page === "words" && (
            <>
              {heading(
                "단어장과 복습",
                "배운 표현을 기억할 수 있도록 복습 시기를 조정해요.",
              )}
              <section className="card stack">
                <div className="between">
                  <h2>복습 예정 {due.length}개</h2>
                  <Button
                    disabled={!due.length}
                    onClick={() => {
                      setReview(due[0].id);
                      setRevealed(false);
                    }}
                  >
                    복습 시작
                  </Button>
                </div>
                {selectedWord && (
                  <div className="soft stack">
                    <strong className="foreign">{selectedWord.term}</strong>
                    {revealed ? (
                      <>
                        <p>{selectedWord.meaning}</p>
                        <p>{selectedWord.example}</p>
                        <div className="button-row">
                          <Button
                            variant="outline"
                            onClick={() => reviewUpdate(selectedWord, false)}
                          >
                            다시 보고 싶어요
                          </Button>
                          <Button
                            onClick={() => reviewUpdate(selectedWord, true)}
                          >
                            기억했어요
                          </Button>
                        </div>
                      </>
                    ) : (
                      <Button
                        variant="outline"
                        onClick={() => setRevealed(true)}
                      >
                        뜻 확인하기
                      </Button>
                    )}
                  </div>
                )}
                <small>
                  복습 정답률{" "}
                  {state.words.some((w) => w.attempts)
                    ? Math.round(
                        (state.words.reduce((n, w) => n + w.correct, 0) /
                          state.words.reduce((n, w) => n + w.attempts, 0)) *
                          100,
                      ) + "%"
                    : "기록 없음"}
                </small>
              </section>
              <div className="grid-two">
                {state.words.map((w) => (
                  <article key={w.id} className="card stack">
                    <div className="between">
                      <h3>{w.term}</h3>
                      <span className="pill">숙련도 {w.streak}</span>
                    </div>
                    <p>{w.meaning}</p>
                    <p>{w.example}</p>
                    <small>
                      {w.source} · 첫 학습 {dateKey(w.added)}
                    </small>
                    <small>
                      다음 복습 {dateKey(w.due)}
                      {w.last ? " · 최근 " + dateKey(w.last) : ""}
                    </small>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setReview(w.id);
                        setRevealed(false);
                        window.scrollTo(0, 0);
                      }}
                    >
                      표현 복습
                    </Button>
                  </article>
                ))}
              </div>
              {!state.words.length && (
                <section className="card">
                  <p>어휘 학습 중 표현을 저장하면 단어장이 채워져요.</p>
                  {link("학습 시작하기", () => go("home"))}
                </section>
              )}
            </>
          )}
          {page === "schedule" && (
            <>
              {heading(
                "자투리 시간 관리",
                "생활 패턴에서 부담 없이 학습할 수 있는 시간을 찾아보세요.",
              )}
              <section className="card">
                <form
                  className="stack"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (slot.end === slot.start) {
                      setMessage(
                        "시작 시간과 종료 시간을 다르게 입력해 주세요.",
                      );
                      return;
                    }
                    setState((s) => ({
                      ...s,
                      slots: [...s.slots, { ...slot, id: crypto.randomUUID() }],
                    }));
                    setSlot({ ...slot, title: "" });
                  }}
                >
                  <label>
                    어떤 시간인가요?
                    <input
                      required
                      placeholder="통학, 점심시간, 자기 전…"
                      value={slot.title}
                      onChange={(e) =>
                        setSlot({ ...slot, title: e.target.value })
                      }
                    />
                  </label>
                  <div className="filters">
                    <label>
                      시작 시간
                      <input
                        type="time"
                        required
                        value={slot.start}
                        onChange={(e) =>
                          setSlot({ ...slot, start: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      종료 시간
                      <input
                        type="time"
                        required
                        value={slot.end}
                        onChange={(e) =>
                          setSlot({ ...slot, end: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      학습 환경
                      <select
                        value={slot.environment}
                        onChange={(e) =>
                          setSlot({
                            ...slot,
                            environment: Number(e.target.value),
                          })
                        }
                      >
                        {environments.map((x, i) => (
                          <option key={x} value={i}>
                            {x}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <Button type="submit">
                    <Plus size={17} />
                    시간대 추가
                  </Button>
                </form>
              </section>
              <div className="grid-two">
                {state.slots.map((s) => {
                  const toMinutes = (t: string) =>
                    Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
                  const minutes =
                    (toMinutes(s.end) - toMinutes(s.start) + 1440) % 1440;
                  const pick = recommend(state, minutes, s.environment)[0];
                  return (
                    <article className="card stack" key={s.id}>
                      <div className="between">
                        <h3>{s.title}</h3>
                        <button
                          className="icon-button"
                          aria-label={s.title + " 삭제"}
                          onClick={() =>
                            setState((state) => ({
                              ...state,
                              slots: state.slots.filter((x) => x.id !== s.id),
                            }))
                          }
                        >
                          <X size={18} />
                        </button>
                      </div>
                      <p>
                        {s.start}~{s.end} · {minutes}분 ·{" "}
                        {environments[s.environment]}
                      </p>
                      <p>
                        {pick
                          ? "추천 · " + pick.chunk.title
                          : "가용 시간과 환경에 맞는 학습이 없어요."}
                      </p>
                      {pick && (
                        <Button
                          variant="outline"
                          onClick={() => {
                            selectTime(minutes);
                            selectEnvironment(s.environment);
                            go("home");
                          }}
                        >
                          이 조건으로 추천 보기
                        </Button>
                      )}
                    </article>
                  );
                })}
              </div>
            </>
          )}
          {(page === "my" || page === "settings") && (
            <>
              {heading(
                page === "my" ? "나의 학습 공간" : "사용자 설정",
                auth?.user.email ??
                  "Demo Mode · 이 브라우저에 기록을 저장해요.",
              )}
              <div className="grid-two">
                <section className="card stack">
                  <span className="section-icon">
                    <UserRound size={20} />
                  </span>
                  <h2>학습 프로필</h2>
                  <p>
                    {flags[lang]} {languages[lang]} · {state.profile.level} ·
                    하루 {state.profile.daily}분
                  </p>
                  <Button variant="outline" onClick={() => beginOnboarding()}>
                    언어·수준·학습 목표 수정
                  </Button>
                  {auth ? (
                    <Button
                      variant="ghost"
                      onClick={async () => {
                        await supabase?.auth.signOut();
                        go("home");
                      }}
                    >
                      로그아웃
                    </Button>
                  ) : (
                    <Button variant="ghost" onClick={() => go("auth")}>
                      로그인 및 회원가입
                    </Button>
                  )}
                </section>
                <section className="card stack">
                  <h2>학습 도구</h2>
                  {link("나의 자료 추가", () => go("upload"))}
                  {link("단어장과 복습", () => go("words"))}
                  {link("자투리 시간 관리", () => go("schedule"))}
                  {link("2C2 소개", () => go("landing"))}
                  <Button
                    variant="outline"
                    onClick={() => {
                      const url = URL.createObjectURL(
                        new Blob([JSON.stringify(state.events, null, 2)], {
                          type: "application/json",
                        }),
                      );
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = "2c2-events.json";
                      a.click();
                      setTimeout(() => URL.revokeObjectURL(url), 1000);
                    }}
                  >
                    학습 활동 데이터 내보내기
                  </Button>
                </section>
              </div>
            </>
          )}
        </main>
      </div>
      <nav className="mobile-nav" aria-label="하단 메뉴">
        {nav.map(([key, label, Icon]) => (
          <button
            key={key}
            className={page === key ? "selected" : ""}
            onClick={() => go(key)}
          >
            <Icon size={20} />
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}
