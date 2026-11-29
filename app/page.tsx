"use client";
import {
  AppShell,
  EnvironmentSelector,
  Flashcard,
  LearningRecommendationCard,
  LearningSessionHeader,
  ProgressBar,
  SettingsRow,
  TimeOptionCard,
} from "../components/study-ui";
import {
  certificationGoal,
  examBlueprint,
  exams,
  levelOptions,
  normalizeProfile,
} from "../lib/exams";
import {
  demoActivities,
  planStudy,
  type StudyPlan,
} from "../lib/adaptive-study";
import { difficultyFor, examReferences } from "../lib/exams";
import { Button } from "../components/ui/button";
import { useEffect, useState, useRef } from "react";
import {
  BookOpen,
  House,
  LibraryBig,
  ChartNoAxesCombined,
  UserRound,
  Mic,
  ChevronLeft,
  ChevronRight,
  Play,
  Sparkles,
  Plus,
  CalendarDays,
  Bookmark,
  Settings,
  Map,
  CircleCheck,
  Upload,
  Search,
  Volume2,
  Pause,
  Globe2,
  ExternalLink,
  X,
  Newspaper,
  Film,
  Coffee,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { createClient } from "@supabase/supabase-js";
import type { Session as AuthSession } from "@supabase/supabase-js";
import {
  activityTranslation,
  buildProject,
  examProject,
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
  personalElapsed,
  switchStudyLanguage,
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
  Skill,
  PersonalStudy,
  Activity,
  Session,
} from "../lib/learning";

const nav = [
  ["home", "홈", House],
  ["curriculum", "커리큘럼", Map],
  ["library", "라이브러리", LibraryBig],
  ["growth", "성장", ChartNoAxesCombined],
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
    ["personal", "개인자료 학습"],
    ["finish", "학습 완료"],
    ["project", "학습 프로젝트"],
    ["upload", "나의 자료 추가"],
    ["analysis", "자료 분석 결과"],
  ].map(([key, value]) => [key, value]),
);
const flags = { fr: "🇫🇷", en: "🇬🇧", ja: "🇯🇵", es: "🇪🇸" };
const locales = { fr: "fr-FR", en: "en-GB", ja: "ja-JP", es: "es-ES" };
const greeting = {
  fr: "Bonjour!",
  en: "Hello!",
  ja: "こんにちは！",
  es: "¡Hola!",
};
const languageLabels = {
  fr: "FRANÇAIS",
  en: "ENGLISH",
  ja: "日本語",
  es: "ESPAÑOL",
};
const timestamp = () => Date.now();
const sessionMinutes = (session: Session) =>
  session.seconds === undefined ? session.minutes : session.seconds / 60;
const displayMinutes = (value: number) =>
  new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 2 }).format(value);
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
type Target = { project: Project; chunk: Chunk; plan?: StudyPlan };

export default function App() {
  const [state, setState] = useState<State>(initial);
  const [hydrated, setHydrated] = useState(false);
  const [auth, setAuth] = useState<AuthSession | null>(null);
  const [page, setPage] = useState("home");
  const [minutes, setMinutes] = useState(5);
  const [customTime, setCustomTime] = useState(false);
  const [alt, setAlt] = useState(0);
  const [target, setTarget] = useState<Target | null>(null);
  const [projectOrigin, setProjectOrigin] = useState<"library" | "curriculum">(
    "curriculum",
  );
  const [projectId, setProjectId] = useState("economy");
  const [limit, setLimit] = useState<number | null>(null);
  const [answer, setAnswer] = useState("");
  const [visible, setVisible] = useState(false);
  const [lookup, setLookup] = useState("");
  const [feedback, setFeedback] = useState("");
  const [generating, setGenerating] = useState(false);
  const [personalBudget, setPersonalBudget] = useState(5);
  const [busy, setBusy] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reschedule, setReschedule] = useState(false);
  const [remaining, setRemaining] = useState(3);
  const [speed, setSpeed] = useState(1);
  const [repeat, setRepeat] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [profileDrafts, setProfileDrafts] = useState<
    Partial<Record<Lang, Profile>>
  >({});
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [materialTranslations, setMaterialTranslations] = useState("");
  const [languageDraft, setLanguageDraft] = useState<Lang[]>([]);
  const [personalSkill, setPersonalSkill] = useState<Skill | null>(null);
  const [personalResult, setPersonalResult] = useState<number | null>(null);
  const [timerNow, setTimerNow] = useState(0);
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
    (p) =>
      p.type === "자격증" ||
      state.active.includes(p.id) ||
      p.id === primary?.id,
  );
  const selectedLanguages = state.studyLanguages ?? [state.profile.lang];
  const certification = examBlueprint(state.profile);
  const personalStudy = state.personalStudy;
  const running = personalStudy?.startedAt != null;
  useEffect(() => {
    if (page !== "personal" || !running) return;
    const timer = setInterval(() => setTimerNow(timestamp()), 250);
    return () => clearInterval(timer);
  }, [page, running]);
  const personalSeconds = personalStudy
    ? Math.floor(personalElapsed(personalStudy, timerNow || now) / 1000)
    : 0;
  const personalProject = state.custom.find(
    (p) => p.id === personalStudy?.projectId,
  );
  const formatDuration = (seconds: number) =>
    Math.floor(seconds / 60)
      .toString()
      .padStart(2, "0") +
    ":" +
    (seconds % 60).toString().padStart(2, "0");
  const personalMaterials = state.custom.filter(
    (p) => p.lang === state.profile.lang,
  );
  const sessions = state.completed;
  const today = sessions.filter((s) => dateKey(s.date) === dateKey(now));
  const todayMinutes = today.reduce((a, s) => a + sessionMinutes(s), 0);
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(now - (6 - i) * 86400000);
    const entries = sessions.filter((s) => dateKey(s.date) === dateKey(day));
    return {
      day: dateKey(day).slice(5),
      weekday: new Intl.DateTimeFormat("ko-KR", {
        weekday: "short",
        timeZone: "Asia/Seoul",
      }).format(day),
      minutes: entries.reduce((n, s) => n + sessionMinutes(s), 0),
      entries,
    };
  });
  const weekMinutes = week.reduce((n, d) => n + d.minutes, 0);
  const due = state.words.filter(
    (w) =>
      all.some((p) => w.id.startsWith(p.id)) &&
      Date.parse(w.due) <=
        Math.max(now, ...state.words.map((w) => Date.parse(w.added))),
  );
  const fitting = recommend(state, minutes, state.environment);
  const candidates =
    !fitting.length && minutes < 3
      ? recommend(state, 3, state.environment)
      : fitting;
  const canReview = due.length > 0 && minutes >= 3 && minutes <= 5;
  const recommendations = [
    ...(canReview
      ? [{ skill: "어휘" as const, minutes: 3, target: null }]
      : []),
    ...candidates
      .filter(
        (candidate, index) =>
          !(canReview && candidate.chunk.skill === "어휘") &&
          candidates.findIndex(
            (item) => item.chunk.skill === candidate.chunk.skill,
          ) === index,
      )
      .map((target) => ({
        skill: target.chunk.skill,
        minutes: target.chunk.minutes,
        target,
      })),
  ];
  const rec = recommendations[alt % Math.max(1, recommendations.length)];
  const recorded = target ? (state.positions[target.chunk.id] ?? 0) : 0;
  const position = target
    ? Math.min(recorded, target.chunk.activities.length - 1)
    : 0;
  const activity = target?.chunk.activities[position];
  const detail = [...all, ...catalog, ...state.custom].find(
    (p) => p.id === projectId,
  );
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
  const quiz =
    activity?.choices ??
    (target?.project.lang === "fr" &&
    target.chunk.skill === "문법" &&
    activity?.answer
      ? {
          de: ["à", "de", "en"],
          que: ["qui", "où", "que"],
          viennes: ["viennes", "viens", "venais"],
          반과거: ["복합과거", "반과거", "대과거"],
        }[activity.answer]
      : undefined);
  function stopAudio() {
    speechToken++;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }
  function go(route: string) {
    stopAudio();
    setPage(route);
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
        event(
          { ...s, environment: n, profile: { ...s.profile, environment: n } },
          "environment_selected",
          n,
        ),
        "recommendation_generated",
        { minutes, environment: n },
      ),
    );
  }
  function start(item: Target, accepted = false) {
    const draft = state.generatedDrafts?.[item.chunk.id];
    const selected = item.plan ? item : draft ? { ...item, ...draft } : item;
    setTarget(selected);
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
        {
          ...s,
          paused: item.chunk.id,
          generatedDrafts: selected.plan
            ? {
                ...s.generatedDrafts,
                [item.chunk.id]: {
                  plan: selected.plan,
                  chunk: selected.chunk,
                  projectId: item.project.id,
                },
              }
            : s.generatedDrafts,
        },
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
  async function generateStudy(item: Target) {
    if (generating) return;
    if (state.generatedDrafts?.[item.chunk.id]) {
      start(item, true);
      return;
    }
    const plan = planStudy(state.profile, item.chunk, minutes, state.completed);
    const profile = state.profile;
    const exam = examBlueprint(profile);
    const origin = location.href;
    setGenerating(true);
    try {
      let generated: { activities: Activity[] } | null = null;
      try {
        const response = await ai("study", {
          lang: profile.lang,
          currentLevel: profile.level,
          targetLevel: exam?.level,
          exam: exam?.name,
          examTask: exam?.tasks.find(
            ([skill]) => skill === item.chunk.skill,
          )?.[1],
          practiceLevel: plan.practiceLevel,
          difficulty: difficultyFor(plan.practiceLevel, profile.lang),
          minutes: plan.budgetMinutes,
          count: plan.activityCount,
          skill: item.chunk.skill,
          topic: item.project.topic,
          examples: item.chunk.activities
            .slice(0, 3)
            .map((a) => a.text)
            .join("\n")
            .slice(0, 2400),
        });
        if (response?.activities?.length === plan.activityCount)
          generated = response;
      } catch {
        /* Use local exercises when the API is unavailable. */
      }
      if (origin !== location.href) return;
      const activities =
        generated?.activities ??
        demoActivities(profile, item.chunk, plan, item.project.level);
      start(
        {
          ...item,
          plan,
          chunk: { ...item.chunk, minutes: plan.budgetMinutes, activities },
        },
        true,
      );
    } finally {
      setGenerating(false);
    }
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
      const metrics = target.plan
        ? {
            seconds: Math.max(0, Math.floor(elapsed / 1000)),
            generated: target.plan,
          }
        : undefined;
      const next = complete(
        s,
        target.project,
        target.chunk,
        duration,
        undefined,
        metrics,
      );
      if (next === s) return s;
      const generatedDrafts = { ...next.generatedDrafts };
      delete generatedDrafts[target.chunk.id];
      const recorded = event(
        { ...next, generatedDrafts },
        "learning_completed",
        target.chunk.id,
      );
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
  function openProject(
    id: string,
    origin: "library" | "curriculum" = "curriculum",
  ) {
    setProjectOrigin(origin);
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
  function savedProfile(language: Lang) {
    const existing =
      language === state.profile.lang
        ? state.profile
        : state.languageSettings?.[language]?.profile;
    return normalizeProfile(
      existing ?? {
        ...defaultProfile,
        lang: language,
        goals: [],
        topics: [],
        level: language === "ja" ? "N5" : defaultProfile.level,
      },
    );
  }

  function editLanguage(language: Lang) {
    if (language === profile.lang) return;
    setProfileDrafts((drafts) => ({ ...drafts, [profile.lang]: profile }));
    setProfile(profileDrafts[language] ?? savedProfile(language));
    setDiagnose(false);
    setDiagnostic([]);
  }

  function beginOnboarding(fresh = false, startingStep = 0) {
    const start = fresh
      ? { ...defaultProfile, goals: [], topics: [] }
      : savedProfile(state.profile.lang);
    setProfile(start);
    setProfileDrafts({});
    setLanguageDraft(fresh ? [defaultProfile.lang] : selectedLanguages);
    setStep(startingStep);
    setDiagnostic([]);
    setDiagnose(false);
    log("onboarding_started");
    go("onboarding");
  }

  async function savePlan() {
    const profiles = languageDraft.map((language) =>
      language === profile.lang
        ? profile
        : (profileDrafts[language] ?? savedProfile(language)),
    );
    const invalid = profiles.find(
      (p) => p.goals.includes(certificationGoal) && !examBlueprint(p),
    );
    if (invalid) {
      editLanguage(invalid.lang);
      setStep(2);
      setMessage(
        languages[invalid.lang] + " 자격증의 목표 레벨을 선택해 주세요.",
      );
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const entries = await Promise.all(
        profiles.map(
          async (p) =>
            [
              p.lang,
              { profile: p, aiPlan: (await ai("plan", p)) ?? undefined },
            ] as const,
        ),
      );
      const settings = Object.fromEntries(entries);
      setState((s) => {
        const activeLanguage = languageDraft.includes(s.profile.lang)
          ? s.profile.lang
          : languageDraft[0];
        const current = settings[activeLanguage];
        const preferred = profiles.flatMap((p) => {
          if (
            [...catalog, ...s.custom].some(
              (item) => item.lang === p.lang && s.active.includes(item.id),
            )
          )
            return [];
          const project =
            catalog.find(
              (item) =>
                item.lang === p.lang &&
                (p.goals.some((g) => g.includes(item.type)) ||
                  p.topics.includes(item.topic)),
            ) ?? catalog.find((item) => item.lang === p.lang);
          return project ? [project.id] : [];
        });
        return event(
          {
            ...s,
            profile: current.profile,
            aiPlan: current.aiPlan,
            studyLanguages: languageDraft,
            languageSettings: {
              ...s.languageSettings,
              [s.profile.lang]: { profile: s.profile, aiPlan: s.aiPlan },
              ...settings,
            },
            environment: current.profile.environment,
            active: [...s.active, ...preferred],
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

  async function revealMeaning() {
    if (!activity || !target) return;
    setVisible(!visible);
    if (
      visible ||
      activityTranslation(activity) ||
      target.chunk.skill !== "어휘"
    )
      return;
    const key = activity.text;
    if (translations[key]) return;
    setTranslations((prev) => ({
      ...prev,
      [key]: "한국어 뜻을 확인하고 있어요…",
    }));
    try {
      const translated = await ai("translate", {
        text: key,
        lang: target.project.lang,
      });
      setTranslations((prev) => ({
        ...prev,
        [key]:
          translated?.translation ??
          "이 문장의 한국어 뜻이 등록되어 있지 않아요. 자료를 추가할 때 한국어 번역을 함께 입력할 수 있어요.",
      }));
    } catch {
      setTranslations((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      setMessage("한국어 뜻을 가져오지 못했어요. 다시 시도해 주세요.");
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
      const translatedLines = materialTranslations
        .split("\n")
        .map((line) => line.trim());
      const sourceSentences =
        clean
          .match(/[^.!?。！？\n]+[.!?。！？]*/g)
          ?.map((line) => line.trim())
          .filter(Boolean) ?? [];
      p.chunks.forEach((chunk) =>
        chunk.activities.forEach((item) => {
          const position = sourceSentences.indexOf(item.text.trim());
          if (!item.translation && position >= 0)
            item.translation = translatedLines[position] || undefined;
        }),
      );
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
  const progress = (value: number) => <ProgressBar value={value} />;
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
  const pendingPersonal = state.personalResume?.[lang];

  function startPersonal(
    material: Pick<PersonalStudy, "projectId" | "title" | "lang" | "skill">,
    budgetMinutes = minutes,
  ) {
    const time = timestamp();
    const id = crypto.randomUUID();
    setTimerNow(time);
    setPersonalResult(null);
    setState((s) => {
      if (s.personalStudy) return s;
      const pending = { ...s.personalResume };
      if (
        pending[material.lang]?.projectId === material.projectId &&
        pending[material.lang]?.skill === material.skill
      )
        delete pending[material.lang];
      return {
        ...s,
        personalResume: pending,
        personalStudy: {
          ...material,
          id,
          elapsedMs: 0,
          startedAt: time,
          budgetMinutes,
        },
      };
    });
  }

  function togglePersonalTimer() {
    const time = timestamp();
    setTimerNow(time);
    setState((s) => {
      const study = s.personalStudy;
      if (!study) return s;
      return {
        ...s,
        personalStudy: {
          ...study,
          elapsedMs: personalElapsed(study, time),
          startedAt: study.startedAt === null ? time : null,
        },
      };
    });
  }

  function finishPersonal(resumeLater: boolean) {
    if (!personalStudy) return;
    const time = timestamp();
    const seconds = Math.floor(personalElapsed(personalStudy, time) / 1000);
    setPersonalResult(seconds);
    setState((s) => {
      if (s.personalStudy?.id !== personalStudy.id) return s;
      return event(
        {
          ...s,
          personalStudy: undefined,
          personalResume: resumeLater
            ? {
                ...s.personalResume,
                [personalStudy.lang]: {
                  projectId: personalStudy.projectId,
                  title: personalStudy.title,
                  lang: personalStudy.lang,
                  skill: personalStudy.skill,
                },
              }
            : s.personalResume,
          completed: [
            ...s.completed,
            {
              id: personalStudy.id,
              projectId: personalStudy.projectId,
              title: personalStudy.title,
              skill: personalStudy.skill,
              minutes: Math.round(seconds / 60),
              seconds,
              date: new Date(time).toISOString(),
            },
          ],
        },
        "personal_study_completed",
        { skill: personalStudy.skill, seconds },
      );
    });
    if (resumeLater) go("home");
  }

  function saveTextbook(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = String(
      new FormData(event.currentTarget).get("textbook") ?? "",
    ).trim();
    if (!title) return;
    const project = buildProject(
      crypto.randomUUID(),
      title,
      "나의 자료",
      "교재",
      lang,
      state.profile.level,
      "",
      "내 교재",
    );
    setState((s) => ({ ...s, custom: [...s.custom, project] }));
    openProject(project.id, "library");
  }

  const pausedDraft = state.paused
    ? state.generatedDrafts?.[state.paused]
    : undefined;
  const pausedProject = all.find((p) => p.id === pausedDraft?.projectId);
  const resume =
    pausedDraft && pausedProject
      ? {
          project: pausedProject,
          chunk: pausedDraft.chunk,
          plan: pausedDraft.plan,
        }
      : all
          .flatMap((project) =>
            project.chunks.map((chunk) => ({ project, chunk })),
          )
          .find((c) => c.chunk.id === state.paused);
  const card = (
    p: Project,
    library = false,
    origin: "library" | "curriculum" = library ? "library" : "curriculum",
  ) => {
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
        <button
          className="plain-title"
          onClick={() => openProject(p.id, origin)}
        >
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
                  else openProject(p.id, origin);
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
            <div className="between">
              <span>학습 진행률</span>
              <strong>{projectProgress(p, state)}%</strong>
            </div>
            {progress(projectProgress(p, state))}
            <ol className="project-steps">
              {p.chunks.slice(0, 5).map((c) => {
                const done = sessions.some((entry) => entry.id === c.id);
                const next = firstChunk(p)?.id === c.id;
                return (
                  <li
                    key={c.id}
                    data-status={done ? "done" : next ? "next" : "later"}
                  >
                    {done ? (
                      <CircleCheck size={17} />
                    ) : next ? (
                      <Play size={16} />
                    ) : (
                      <span className="step-dot" />
                    )}
                    {c.title}
                    {next && <small>다음 학습</small>}
                  </li>
                );
              })}
            </ol>
            <div className="button-row">
              {firstChunk(p) && (
                <Button
                  onClick={() => {
                    const chunk = firstChunk(p);
                    if (chunk) start({ project: p, chunk });
                  }}
                >
                  다음 학습 시작
                </Button>
              )}
              {link("프로젝트 보기", () => openProject(p.id, origin))}
            </div>
          </>
        )}
      </article>
    );
  };
  const isFlashcard = !!activity?.word && target?.chunk.skill === "어휘";
  const PracticePanel = isFlashcard ? "details" : "div";
  return (
    <AppShell
      page={page}
      tabs={nav}
      navigate={go}
      activeTab={page === "project" ? projectOrigin : undefined}
    >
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
          <section className="welcome">
            <p className="meta language-kicker">
              {languageLabels[lang]} · {state.profile.level}
            </p>
            <div className="between home-language">
              <h1>{greeting[lang]}</h1>
              <label className="sr-only" htmlFor="home-language">
                학습 언어 전환
              </label>
              <select
                id="home-language"
                value={lang}
                onChange={(e) => {
                  setState((s) =>
                    switchStudyLanguage(s, e.target.value as Lang),
                  );
                  setLibraryLang(null);
                  setAlt(0);
                }}
              >
                {selectedLanguages.map((language) => (
                  <option key={language} value={language}>
                    {languages[language]}
                  </option>
                ))}
              </select>
              <Button variant="ghost" onClick={() => beginOnboarding()}>
                언어 관리
              </Button>
            </div>
            <p>오늘도 조금씩 {languages[lang]}에 가까워져요.</p>
          </section>
          <section className="today">
            <div className="between">
              <span>오늘의 누적 학습</span>
              <strong>
                {displayMinutes(todayMinutes)} / {state.profile.daily}분
              </strong>
            </div>
            <ProgressBar
              label="오늘의 누적 학습 목표"
              value={(todayMinutes / state.profile.daily) * 100}
            />
          </section>
          <section
            className="time-section"
            aria-labelledby="available-time"
            data-custom={customTime}
          >
            <h2 id="available-time">지금, 시간이 얼마나 있나요?</h2>
            <div className="time-grid">
              {[3, 5, 10, 15, 20, 30].map((n) => (
                <TimeOptionCard
                  key={n}
                  minutes={n}
                  selected={!customTime && minutes === n}
                  onClick={() => {
                    setCustomTime(false);
                    selectTime(n);
                  }}
                />
              ))}
            </div>
            <Button
              className="custom-time"
              variant="ghost"
              aria-expanded={customTime}
              onClick={() => setCustomTime(!customTime)}
            >
              시간 직접 입력
            </Button>
            {customTime && (
              <label className="inline-label">
                가용 시간 (분)
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={minutes}
                  onChange={(e) => selectTime(Number(e.target.value))}
                />
              </label>
            )}
          </section>
          <EnvironmentSelector
            value={state.environment}
            onChange={selectEnvironment}
          />
          <LearningRecommendationCard
            item={rec ? { skill: rec.skill, minutes } : null}
            generating={generating}
            onStart={() => {
              if (!rec || generating) return;
              if (rec.target) {
                void generateStudy(rec.target);
                return;
              }
              const project = all.find((p) => due[0].id.startsWith(p.id));
              if (!project) return;
              void generateStudy({
                project,
                chunk: {
                  id: "review-" + crypto.randomUUID(),
                  title: "기억할 표현 복습하기",
                  skill: "어휘",
                  minutes,
                  environment: 0,
                  requires: [],
                  activities: due.map((w) => ({
                    title: w.term,
                    text: w.example,
                    note: w.meaning,
                    prompt: w.term + "의 뜻을 적어 보세요.",
                    answer: w.meaning.split(" · ")[0],
                  })),
                },
              });
            }}
            onPersonal={() => {
              if (!rec) return;
              setPersonalBudget(minutes);
              setPersonalResult(null);
              setPersonalSkill(rec.skill);
              setTimerNow(timestamp());
              go("personal");
            }}
            onAlternative={() => {
              setAlt(alt + 1);
              if (rec) log("recommendation_skipped", rec.skill);
            }}
            onExplore={() => go("library")}
          />
          <section className="home-extras">
            <h2>나의 학습</h2>
            {personalStudy && (
              <SettingsRow
                icon={Play}
                title="개인자료 타이머 열기"
                value={personalStudy.title}
                onClick={() => {
                  setPersonalResult(null);
                  setTimerNow(timestamp());
                  go("personal");
                }}
              />
            )}
            {!personalStudy && pendingPersonal && (
              <SettingsRow
                icon={Play}
                title="이어서 공부하기"
                value={pendingPersonal.title}
                onClick={() => {
                  startPersonal(pendingPersonal);
                  go("personal");
                }}
              />
            )}
            {resume && (
              <SettingsRow
                icon={Play}
                title="이어서 공부하기"
                value={resume.chunk.title}
                onClick={() => start(resume)}
              />
            )}
            {primary && (
              <SettingsRow
                icon={BookOpen}
                title="진행 중인 프로젝트"
                value={primary.title}
                onClick={() => openProject(primary.id)}
              />
            )}
            <SettingsRow
              icon={CircleCheck}
              title="오늘 완료한 학습"
              value={today.length + "개"}
              onClick={() => go("growth")}
            />
            <SettingsRow
              icon={Plus}
              title="나의 자료 추가"
              onClick={() => go("upload")}
            />
          </section>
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
              당신이 하고 싶었던 언어 공부를 오늘의 자투리 시간 속에 담아보세요.
            </p>
            <Button onClick={() => go("auth")}>나의 언어 공부 시작하기</Button>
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
            <button
              className="icon-button"
              aria-label="이전 단계"
              onClick={() => (step > 0 ? setStep(step - 1) : go("my"))}
            >
              <ChevronLeft size={21} />
            </button>
            <span className="muted">{step + 1} / 7 단계</span>
          </div>
          {progress(((step + 1) / 7) * 100)}
          {heading(
            [
              "어떤 언어를 배우고 싶나요?",
              "현재 수준을 알려주세요",
              "무엇을 이루고 싶나요?",
              "어떤 콘텐츠에 관심 있나요?",
              "어떻게 공부하고 싶나요?",
              "하루에 얼마나 공부하고 싶나요?",
              "나의 학습 계획을 확인하세요",
            ][step],
            [
              "학습할 언어를 한 개 이상 고르세요.",
              "잘 모르겠다면 짧은 진단을 시작하세요.",
              "여러 목표를 선택할 수 있어요.",
              "관심 있는 주제를 골라 주세요.",
              "다른 영역도 함께 연습할 수 있도록 구성해요.",
              "자투리 시간을 합친 누적 목표를 골라 주세요.",
              "이 계획은 커리큘럼에서 다시 수정할 수 있어요.",
            ][step],
          )}
          {step === 0
            ? chips(
                Object.values(languages),
                languageDraft.map((key) => languages[key]),
                (value) => {
                  const language = (Object.keys(languages) as Lang[]).find(
                    (key) => languages[key] === value,
                  );
                  if (!language) return;
                  const next = languageDraft.includes(language)
                    ? languageDraft.filter((key) => key !== language)
                    : [...languageDraft, language];
                  setLanguageDraft(next);
                  if (next.length && !next.includes(profile.lang))
                    editLanguage(next[0]);
                },
              )
            : languageDraft.length > 1 && (
                <div className="stack">
                  <strong>설정 중인 언어 · {languages[profile.lang]}</strong>
                  {chips(
                    languageDraft.map((key) => languages[key]),
                    [languages[profile.lang]],
                    (value) => {
                      const next = languageDraft.find(
                        (key) => languages[key] === value,
                      );
                      if (next) editLanguage(next);
                    },
                  )}
                </div>
              )}
          {step === 1 && (
            <>
              {chips(levelOptions(profile.lang), [profile.level], (v) => {
                setProfile({ ...profile, level: v });
                setDiagnose(v === "잘 모르겠어요");
              })}
              {diagnose && (
                <div className="soft stack">
                  <p>학습용 간이 진단이에요. 공식 인증 시험이 아닙니다.</p>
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
                                profile.lang === "ja"
                                  ? score === 4
                                    ? "N4"
                                    : "N5"
                                  : score === 4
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
              {profile.goals.includes(certificationGoal) && (
                <label>
                  {exams[profile.lang].name} 목표 레벨
                  <select
                    value={profile.examLevel ?? ""}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        examLevel: e.target.value || undefined,
                      })
                    }
                  >
                    <option value="">목표 레벨 선택</option>
                    {exams[profile.lang].levels.map((level) => (
                      <option key={level}>{level}</option>
                    ))}
                  </select>
                </label>
              )}
              <label>
                직접 목표 입력
                <input
                  value={profile.goals.find((g) => !goals.includes(g)) ?? ""}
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
                      daily: Math.max(1, Math.min(180, Number(e.target.value))),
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
              {chips(environments, [environments[profile.environment]], (v) =>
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
                3~10분 학습으로 표현을 익히고, 관련 독해와 응용으로 이어가요.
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
              disabled={
                busy ||
                (step === 0 && !languageDraft.length) ||
                (step === 1 && diagnose) ||
                (step === 2 &&
                  profile.goals.includes(certificationGoal) &&
                  !examBlueprint(profile))
              }
              onClick={() => (step < 6 ? setStep(step + 1) : void savePlan())}
            >
              {step === 6 ? (busy ? "계획 생성 중…" : "커리큘럼 생성") : "다음"}
            </Button>
          </div>
        </section>
      )}
      {page === "curriculum" && (
        <>
          {heading(
            "나의 커리큘럼",
            languageLabels[lang] + " · " + state.profile.level,
          )}
          <section className="card curriculum-banner">
            <div className="eyebrow">
              <Globe2 size={17} /> 장기 목표
            </div>
            <h2>
              {state.profile.goals.join(" · ") || "기초 역량을 체계적으로 쌓기"}
            </h2>
            <p>
              {flags[lang]} {languages[lang]} · {state.profile.level} · 하루{" "}
              {state.profile.daily}분
            </p>
            {certification && (
              <div className="stack">
                <strong>
                  {certification.name} {certification.level} 시험 대비
                </strong>
                <a
                  href={
                    certification.name === "DALF"
                      ? "https://www.france-education-international.fr/diplome/dalf"
                      : examReferences[lang]
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  시험 공식 안내
                </a>
                <p>{difficultyFor(certification.level, lang)}</p>
                <p>
                  {certification.tasks.map(([, title]) => title).join(" · ")}
                </p>
                <Button
                  variant="outline"
                  onClick={() => {
                    const project = examProject(state.profile);
                    if (project) openProject(project.id);
                  }}
                >
                  시험 유형 연습 시작
                </Button>
              </div>
            )}
            {state.aiPlan && <p>{state.aiPlan.summary}</p>}
            <Button variant="outline" onClick={() => beginOnboarding()}>
              목표와 학습 계획 수정
            </Button>
          </section>
          <div className="lower-heading">
            <h2>16주 로드맵</h2>
            <p>
              학습 기간은 진행을 돕는 기준이며 특정 수준 도달을 보장하지 않아요.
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
              <article
                className="timeline-stage"
                key={i}
                aria-current={i === 0 ? "step" : undefined}
              >
                <span className="period">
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
          <section className="stack">
            <div className="between">
              <h2>나의 자료</h2>
              {link("자료 추가", () => go("upload"))}
            </div>
            {state.custom.length ? (
              <div className="grid-two">
                {state.custom.map((p) => card(p, true, "curriculum"))}
              </div>
            ) : (
              <p>추가한 자료가 여기에 표시돼요.</p>
            )}
          </section>
          <div className="lower-heading between">
            <h2>진행 중인 프로젝트</h2>
            {link("콘텐츠 추가", () => go("library"))}
          </div>
          <div className="grid-two">{activeProjects.map((p) => card(p))}</div>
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
                {state.active.includes(detail.id)
                  ? "커리큘럼에 추가됨"
                  : "커리큘럼에 추가"}
              </Button>
              {projectOrigin === "library" && (
                <Button variant="ghost" onClick={() => go("library")}>
                  라이브러리로 돌아가기
                </Button>
              )}
              {activeProjects.some((p) => p.id === detail.id) && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setState((s) => ({
                      ...s,
                      active: s.active.filter((id) => id !== detail.id),
                      excluded: [...(s.excluded ?? []), detail.id],
                    }));
                    go(projectOrigin);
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
                    {done ? <CircleCheck size={20} /> : <BookOpen size={20} />}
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
                                detail.chunks.find((s) => s.id === id)?.title,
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
          <LearningSessionHeader
            position={position}
            total={target.chunk.activities.length}
            onBack={() => pause(true)}
            onAdjust={() => setReschedule(!reschedule)}
            expanded={reschedule}
          />
          <div className="between study-title">
            <div>
              <h1>{target.chunk.title}</h1>
              <p className="meta">
                {target.project.title} · 약 {target.chunk.minutes}분
              </p>
            </div>
            <button
              className="icon-button"
              aria-label={paused ? "재개" : "일시정지"}
              onClick={() => {
                if (paused) {
                  setPaused(false);
                  setStarted(timestamp());
                  log("learning_resumed", target.chunk.id);
                } else pause(false);
              }}
            >
              {paused ? <Play size={18} /> : <Pause size={18} />}
            </button>
          </div>
          {reschedule && (
            <section className="soft stack" aria-label="남은 시간 조정">
              <h2>남은 시간에 맞춰 나누기</h2>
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
            </section>
          )}
          {target.plan && (
            <p className="meta">
              연습 수준 {target.plan.practiceLevel} ·{" "}
              {target.plan.budgetMinutes}분 · {target.plan.activityCount}개
              {target.plan.fasterPace
                ? " · 완료 속도를 반영해 분량을 늘렸어요"
                : ""}
            </p>
          )}
          <div className="study-layout">
            <section className="study-card stack">
              {paused ? (
                <div className="soft">
                  <h2>잠시 쉬어가요.</h2>
                  <p>현재 위치를 저장했어요.</p>
                </div>
              ) : (
                <>
                  {activity.word && target.chunk.skill === "어휘" ? (
                    <Flashcard
                      word={activity.word}
                      example={activity.text}
                      note={activity.note}
                      translation={
                        activityTranslation(activity) ??
                        translations[activity.text]
                      }
                      language={target.project.lang}
                      visible={visible}
                      playing={speaking}
                      saved={state.words.some(
                        (w) => w.id === target.project.id + activity.word,
                      )}
                      onToggle={() => void revealMeaning()}
                      onPlay={() =>
                        speaking
                          ? stopAudio()
                          : play(activity.word!, target.project.lang)
                      }
                      onSave={() => addWord(activity, target.project)}
                    />
                  ) : (
                    <div
                      className={
                        "study-material " +
                        (target.chunk.skill === "말하기" ? "conversation" : "")
                      }
                    >
                      <h2>{activity.title}</h2>
                      {target.chunk.skill === "독해" && (
                        <small>{target.project.source}</small>
                      )}
                      {target.chunk.skill !== "듣기" && (
                        <div className="foreign" lang={target.project.lang}>
                          {activity.text}
                        </div>
                      )}
                      {target.chunk.skill === "말하기" && answer.trim() && (
                        <p className="reply">{answer}</p>
                      )}
                    </div>
                  )}
                  {readingWords.length > 0 && (
                    <>
                      <div className="chips">
                        {readingWords.map(([word, meaning]) => (
                          <button
                            key={word}
                            className={
                              lookup.startsWith(word + " · ") ? "selected" : ""
                            }
                            onClick={() => setLookup(word + " · " + meaning)}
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
                    <div className="audio-player button-row">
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
                  {!(activity.word && target.chunk.skill === "어휘") && (
                    <>
                      <Button
                        variant="outline"
                        aria-expanded={visible}
                        onClick={() => void revealMeaning()}
                      >
                        {visible
                          ? "설명 숨기기"
                          : target.chunk.skill === "듣기"
                            ? "스크립트 보기"
                            : target.chunk.skill === "어휘"
                              ? "뜻 확인하기"
                              : "번역·해설 보기"}
                      </Button>
                      {visible && (
                        <div className="soft">
                          {target.chunk.skill === "듣기" && (
                            <p lang={target.project.lang}>{activity.text}</p>
                          )}
                          {target.chunk.skill === "어휘"
                            ? (activityTranslation(activity) ??
                              translations[activity.text] ??
                              "한국어 뜻을 확인할 수 없어요.")
                            : activity.note}
                        </div>
                      )}
                    </>
                  )}
                  <PracticePanel className="practice">
                    {isFlashcard && <summary>표현 연습하기</summary>}
                    {quiz && (
                      <fieldset className="quiz-options">
                        <legend>{activity.prompt}</legend>
                        {quiz.map((option) => (
                          <button
                            key={option}
                            aria-pressed={answer === option}
                            data-correct={
                              answer === option && option === activity.answer
                            }
                            onClick={() => {
                              setAnswer(option);
                              setFeedback(
                                option === activity.answer
                                  ? "맞았어요. " + activity.note
                                  : "문장 속 표현의 역할을 살펴보고 다시 골라 보세요.",
                              );
                            }}
                          >
                            {option}
                            {answer === option &&
                              option === activity.answer && (
                                <CircleCheck size={18} />
                              )}
                          </button>
                        ))}
                      </fieldset>
                    )}
                    {!quiz && (activity.prompt || activity.word) && (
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
                    {!quiz && !!answer.trim() && (
                      <div className="button-row">
                        <Button
                          variant="outline"
                          disabled={busy}
                          onClick={() => void checkAnswer()}
                        >
                          {busy
                            ? "피드백을 받는 중…"
                            : target.chunk.skill === "작문"
                              ? "피드백 요청"
                              : "답변 확인"}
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
                        {target.chunk.skill === "작문" && answer.trim() && (
                          <p className="writing-original">
                            <strong>내 문장</strong>
                            <br />
                            {answer}
                          </p>
                        )}
                        {feedback}
                        {target.chunk.skill === "말하기" &&
                          playButton(
                            feedback.split("\n").at(-1) ?? "",
                            target.project.lang,
                          )}
                      </div>
                    )}
                  </PracticePanel>
                  <div className="study-controls">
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
                    <Button className="full-button" onClick={advance}>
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
            <div className="study-exit">
              <Button variant="ghost" onClick={() => pause(true)}>
                나중에 이어서 하기
              </Button>
              {target.project.url && (
                <a href={target.project.url} target="_blank" rel="noreferrer">
                  원문 보기
                </a>
              )}
            </div>
          </div>
        </>
      )}
      {page === "finish" && target && (
        <motion.section
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="finish stack"
        >
          <div className="finish-heading">
            <CircleCheck size={48} />
            <h1>
              {sessions.find((s) => s.id === target.chunk.id)?.minutes ?? 1}분의
              공부가 쌓였어요.
            </h1>
            <p>작은 학습이 하나의 목표로 연결되고 있어요.</p>
          </div>
          <section className="card stack">
            <h2>오늘의 학습 성과</h2>
            <p>
              <CircleCheck size={16} /> {target.chunk.title} 완료
            </p>
            {target.chunk.activities.some((a) => a.word) && (
              <p>
                핵심 표현{" "}
                {
                  new Set(
                    target.chunk.activities.flatMap((a) =>
                      a.word ? [a.word] : [],
                    ),
                  ).size
                }
                개 학습
              </p>
            )}
            <p>
              {target.project.title} · {projectProgress(target.project, state)}%
              완료
            </p>
          </section>
          <section className="today">
            <div className="between">
              <span>오늘의 누적 학습 시간</span>
              <strong>
                {displayMinutes(todayMinutes)} / {state.profile.daily}분
              </strong>
            </div>
            <ProgressBar
              label="오늘의 누적 학습 목표"
              value={(todayMinutes / state.profile.daily) * 100}
            />
          </section>
          {(() => {
            const next = firstChunk(target.project);
            return (
              next && (
                <section className="card stack">
                  <small>다음 학습</small>
                  <h2>{next.title}</h2>
                  <p>
                    {next.minutes}분 · {next.skill}
                  </p>
                </section>
              )
            );
          })()}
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
              <small>1점 전혀 부담스럽지 않았음 · 5점 매우 부담스러웠음</small>
            </div>
          )}
          <div className="button-row">
            <Button className="full-button" onClick={() => go("home")}>
              홈으로 돌아가기
            </Button>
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
          {heading("라이브러리", "내가 좋아하는 콘텐츠로 공부해요.")}
          <section className="library-tools stack">
            <Button variant="outline" onClick={() => go("upload")}>
              <Plus size={17} /> 나의 자료 추가
            </Button>
            <label className="search">
              <Search size={19} />
              <input
                aria-label="콘텐츠 검색"
                placeholder="콘텐츠 검색"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            {chips(
              [
                "전체",
                "나의 자료",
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
              ],
              [type],
              setType,
            )}
            <details className="filter-details">
              <summary>상세 필터</summary>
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
                      "N5",
                      "N4",
                      "N3",
                      "N2",
                      "N1",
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
                    {["전체", ...new Set(libraryItems.map((p) => p.topic))].map(
                      (x) => (
                        <option key={x}>{x}</option>
                      ),
                    )}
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
            </details>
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
                조건에 맞는 콘텐츠가 없어요. 필터를 바꾸거나 나의 자료를 추가해
                보세요.
              </p>
              <Button variant="outline" onClick={() => go("upload")}>
                나의 자료 추가
              </Button>
            </section>
          )}
        </>
      )}
      {page === "personal" && (
        <section className="stack personal-session">
          {heading(
            "개인자료 학습",
            personalStudy
              ? languages[personalStudy.lang] + " · " + personalStudy.skill
              : (personalSkill ?? "학습 시간을 기록해요."),
          )}
          {personalStudy ? (
            <>
              <div className="soft personal-clock">
                <h2>{personalStudy.title}</h2>
                <output aria-live="off" aria-label="남은 학습 시간">
                  {formatDuration(
                    Math.max(
                      0,
                      (personalStudy.budgetMinutes ?? minutes) * 60 -
                        personalSeconds,
                    ),
                  )}
                </output>
                <p>
                  {!running
                    ? "일시정지 중"
                    : personalSeconds >=
                        (personalStudy.budgetMinutes ?? minutes) * 60
                      ? "설정 시간 도달 · 계속 기록 중"
                      : "남은 시간"}
                </p>
                <small>공부한 시간 {formatDuration(personalSeconds)}</small>
              </div>
              {personalProject?.url && (
                <a href={personalProject.url} target="_blank" rel="noreferrer">
                  내 자료 원문 열기
                </a>
              )}
              <div className="study-methods">
                <Button variant="outline" onClick={togglePersonalTimer}>
                  {running ? "잠시 멈추기" : "계속하기"}
                </Button>
                <Button variant="outline" onClick={() => finishPersonal(true)}>
                  나중에 이어하기
                </Button>
                <Button onClick={() => finishPersonal(false)}>학습종료</Button>
              </div>
            </>
          ) : personalResult !== null ? (
            <>
              <p className="soft" role="status">
                학습 시간 {formatDuration(personalResult)}을 성장 기록에
                저장했어요.
              </p>
              <Button onClick={() => go("growth")}>성장 기록 보기</Button>
              <Button variant="ghost" onClick={() => go("home")}>
                홈으로 돌아가기
              </Button>
            </>
          ) : personalSkill ? (
            <>
              <h2>어떤 자료로 공부할까요?</h2>
              {personalMaterials.map((project) => (
                <Button
                  className="personal-material"
                  key={project.id}
                  variant="outline"
                  onClick={() =>
                    startPersonal(
                      {
                        projectId: project.id,
                        title: project.title,
                        lang: project.lang,
                        skill: personalSkill,
                      },
                      personalBudget,
                    )
                  }
                >
                  {project.title}
                </Button>
              ))}
              {!personalMaterials.length && (
                <p className="soft">현재 학습 언어로 추가한 자료가 없어요.</p>
              )}
              <Button variant="ghost" onClick={() => go("upload")}>
                나의 자료 추가
              </Button>
            </>
          ) : (
            <Button onClick={() => go("home")}>
              홈에서 학습 영역 추천받기
            </Button>
          )}
        </section>
      )}
      {page === "upload" && (
        <section className="card narrow">
          {heading(
            "공부하고 싶은 자료가 있나요?",
            "자료를 자투리 시간에 공부할 수 있도록 나눠드려요.",
          )}
          <div className="upload-modes">
            {[
              [ExternalLink, "뉴스 URL", "링크 입력"],
              [BookOpen, "텍스트", "텍스트 붙여넣기"],
              [Upload, "파일", "파일 업로드"],
              [BookOpen, "교재", "내 교재 입력"],
            ].map(([Icon, value, label]) => {
              const ModeIcon = Icon as typeof Upload;
              return (
                <button
                  key={String(value)}
                  aria-pressed={
                    mode === value ||
                    (value === "뉴스 URL" && mode.includes("URL"))
                  }
                  onClick={() => setMode(String(value))}
                >
                  <ModeIcon size={20} />
                  {String(label)}
                </button>
              );
            })}
          </div>
          {mode === "교재" ? (
            <form className="stack" onSubmit={saveTextbook}>
              <label>
                교재 이름
                <input name="textbook" required maxLength={140} />
              </label>
              <Button type="submit">내 교재 저장</Button>
            </form>
          ) : (
            <>
              {mode.includes("URL") &&
                chips(["뉴스 URL", "유튜브 URL"], [mode], setMode)}
              {busy && (
                <p className="notice" role="status">
                  <Sparkles size={17} /> 자료를 작은 학습 단위로 나누고 있어요.
                </p>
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
                <details>
                  <summary>한국어 번역 함께 입력</summary>
                  <label>
                    문장별 한국어 번역 (선택)
                    <textarea
                      rows={3}
                      maxLength={16000}
                      value={materialTranslations}
                      onChange={(e) => setMaterialTranslations(e.target.value)}
                      placeholder="원문의 문장 순서에 맞춰 한 줄씩 입력해 주세요."
                    />
                  </label>
                </details>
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
                          openProject(p.id, "library");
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
            </>
          )}
        </section>
      )}
      {page === "analysis" && analysis && (
        <>
          {heading("자료 분석 결과", analysis.origin)}
          <section className="card stack">
            <div>
              <span className="pill">
                {analysis.project.level} · {languages[analysis.project.lang]} ·{" "}
                {minutesFor(analysis.project)}분
              </span>
              <h2>{analysis.project.title}</h2>
              <p>{analysis.summary}</p>
            </div>
            <div className="soft">
              <strong>주요 표현</strong>
              <p>{analysis.terms.join(" · ") || "원문에서 직접 찾아보세요."}</p>
              {analysis.grammar.length > 0 && (
                <p>주요 문법 · {analysis.grammar.join(" · ")}</p>
              )}
            </div>
            <p>
              학습 영역 ·{" "}
              {[...new Set(analysis.project.chunks.map((c) => c.skill))].join(
                " · ",
              )}
            </p>
            <div className="analysis-units">
              <h2>작은 학습 단위 {analysis.project.chunks.length}개</h2>
              {analysis.project.chunks.slice(0, 6).map((c) => (
                <div className="between divided" key={c.id}>
                  <strong>
                    <BookOpen size={16} /> {c.title}
                  </strong>
                  <small>
                    {c.skill} · {c.minutes}분
                  </small>
                </div>
              ))}
              {analysis.project.chunks.length > 6 && (
                <details>
                  <summary>나머지 학습 보기</summary>
                  {analysis.project.chunks.slice(6).map((c) => (
                    <div className="between divided" key={c.id}>
                      <strong>
                        <BookOpen size={16} /> {c.title}
                      </strong>
                      <small>
                        {c.skill} · {c.minutes}분
                      </small>
                    </div>
                  ))}
                </details>
              )}
            </div>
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
                openProject(p.id, "library");
              }}
            >
              내 커리큘럼에 추가
            </Button>
          </section>
        </>
      )}
      {page === "growth" && (
        <>
          {heading("나의 성장", "작은 시간이 모여 실력이 되고 있어요.")}
          <div className="stat-grid">
            {[
              ["최근 7일", displayMinutes(weekMinutes) + "분"],
              ["완료한 학습", sessions.length + "개"],
              [
                "완료 프로젝트",
                [...catalog, ...state.custom].filter(
                  (p) => projectProgress(p, state) === 100,
                ).length + "개",
              ],
            ].map(([name, value]) => (
              <div key={name} className="card stat">
                <p>{name}</p>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          <section className="card chart">
            <h2>최근 7일 학습 시간</h2>
            <ol
              className="session-chart"
              aria-label="최근 7일 세션별 학습 시간"
            >
              {week.map((day) => (
                <li key={day.day}>
                  <span>
                    {day.weekday} <small>{day.day}</small>
                  </span>
                  <div
                    className="session-track"
                    aria-label={
                      day.entries.length
                        ? day.entries
                            .map(
                              (s) => displayMinutes(sessionMinutes(s)) + "분",
                            )
                            .join(" + ")
                        : "기록 없음"
                    }
                  >
                    {day.entries.map((s) => (
                      <span
                        key={s.id}
                        title={
                          s.title +
                          " · " +
                          displayMinutes(sessionMinutes(s)) +
                          "분"
                        }
                        style={{
                          width:
                            (sessionMinutes(s) /
                              Math.max(1, ...week.map((d) => d.minutes))) *
                              100 +
                            "%",
                        }}
                      />
                    ))}
                  </div>
                  <strong>{displayMinutes(day.minutes)}분</strong>
                </li>
              ))}
            </ol>
          </section>
          <section className="card stack">
            <h2>학습 영역</h2>
            {skills.map((skill, i) => {
              const mins = sessions
                .filter((s) => s.skill === skill)
                .reduce((n, s) => n + sessionMinutes(s), 0);
              return (
                <div key={skill} className="skill-row">
                  <span>{skill}</span>
                  {progress(
                    (mins /
                      Math.max(
                        1,
                        sessions.reduce((n, s) => n + sessionMinutes(s), 0),
                      )) *
                      100,
                  )}
                  <small>{displayMinutes(mins)}분</small>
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
                            weights: weights.map((w, j) => (j === i ? n : w)),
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
          </section>
          <section className="soft insight">
            <h2>
              <Sparkles size={17} /> 학습 조정
            </h2>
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
                  <span>
                    {s.seconds === undefined
                      ? s.minutes + "분"
                      : formatDuration(s.seconds)}
                  </span>
                </div>
              ))
            ) : (
              <p>첫 학습을 완료하면 여기에 기록됩니다.</p>
            )}
            <small>
              학습량과 완료 활동을 기록합니다. 언어 수준 평가는 별도의 진단으로
              확인하세요.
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
                      <Button onClick={() => reviewUpdate(selectedWord, true)}>
                        기억했어요
                      </Button>
                    </div>
                  </>
                ) : (
                  <Button variant="outline" onClick={() => setRevealed(true)}>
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
                  setMessage("시작 시간과 종료 시간을 다르게 입력해 주세요.");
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
                  onChange={(e) => setSlot({ ...slot, title: e.target.value })}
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
                    onChange={(e) => setSlot({ ...slot, end: e.target.value })}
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
            "MY",
            auth?.user.email ?? "데모 학습자 · 이 브라우저에 기록을 저장해요.",
          )}
          <section className="settings-profile">
            <UserRound size={24} />
            <div>
              <h2>학습 프로필</h2>
              <p>
                {flags[lang]} {languages[lang]} · {state.profile.level}
              </p>
            </div>
          </section>
          <section className="settings-group" aria-label="학습 설정">
            <SettingsRow
              icon={Globe2}
              title="나의 학습 언어"
              value={languages[lang]}
              onClick={() => beginOnboarding(false, 0)}
            />
            <SettingsRow
              icon={Map}
              title="현재 수준"
              value={state.profile.level}
              onClick={() => beginOnboarding(false, 1)}
            />
            <SettingsRow
              icon={CircleCheck}
              title="학습 목표"
              value={state.profile.goals[0]}
              onClick={() => beginOnboarding(false, 2)}
            />
            <SettingsRow
              icon={CalendarDays}
              title="하루 학습 목표 시간"
              value={state.profile.daily + "분"}
              onClick={() => beginOnboarding(false, 5)}
            />
            <SettingsRow
              icon={LibraryBig}
              title="관심 콘텐츠"
              value={state.profile.topics[0]}
              onClick={() => beginOnboarding(false, 3)}
            />
            <SettingsRow
              icon={ChartNoAxesCombined}
              title="학습 영역별 선호도"
              onClick={() => beginOnboarding(false, 4)}
            />
            <SettingsRow
              icon={CalendarDays}
              title="나의 생활 패턴"
              value={state.profile.patterns[0]}
              onClick={() => beginOnboarding(false, 5)}
            />
          </section>
          <section className="settings-group" aria-label="학습 도구">
            <SettingsRow
              icon={CalendarDays}
              title="자투리 시간 관리"
              onClick={() => go("schedule")}
            />
            <SettingsRow
              icon={Bookmark}
              title="나의 단어장"
              onClick={() => go("words")}
            />
            <SettingsRow
              icon={Plus}
              title="나의 자료 추가"
              onClick={() => go("upload")}
            />
            <SettingsRow
              icon={Settings}
              title="AI 및 서비스 안내"
              value={auth ? undefined : "Demo Mode"}
              onClick={() => go("auth")}
            />
            <SettingsRow
              icon={BookOpen}
              title="2C2 소개"
              onClick={() => go("landing")}
            />
            <SettingsRow
              icon={UserRound}
              title={auth ? "로그아웃" : "계정 관리"}
              onClick={async () => {
                if (auth) {
                  await supabase?.auth.signOut();
                  go("home");
                } else go("auth");
              }}
            />
            <SettingsRow
              icon={Upload}
              title="학습 활동 데이터 내보내기"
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
            />
          </section>
        </>
      )}
    </AppShell>
  );
}
