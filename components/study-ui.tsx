import type { ReactNode } from "react";
import {
  ArrowLeft,
  Bookmark,
  Check,
  ChevronRight,
  CircleUserRound,
  Clock3,
  Headphones,
  Mic,
  Sparkles,
  Volume2,
  VolumeX,
  type LucideIcon,
} from "lucide-react";
import { Button } from "./ui/button";

type Tab = readonly [string, string, LucideIcon];

export function AppShell({
  page,
  tabs,
  navigate,
  activeTab,
  children,
}: {
  page: string;
  tabs: readonly Tab[];
  navigate: (page: string) => void;
  activeTab?: string;
  children: ReactNode;
}) {
  const active = ["learn", "finish"].includes(page)
    ? "home"
    : page === "project"
      ? "curriculum"
      : ["upload", "analysis"].includes(page)
        ? "library"
        : ["words", "settings", "schedule", "auth"].includes(page)
          ? "my"
          : page;
  return (
    <div className="app-shell" data-page={page}>
      <header className="topbar">
        <button
          className="wordmark"
          onClick={() => navigate("home")}
          aria-label="2C2 홈"
        >
          2C2.
        </button>
        <button
          className="icon-button"
          onClick={() => navigate("my")}
          aria-label="프로필"
        >
          <CircleUserRound size={21} />
        </button>
      </header>
      <main key={page} className="main" id="main">
        {children}
      </main>
      <nav className="bottom-nav" aria-label="주 메뉴">
        {tabs.map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => navigate(key)}
            aria-current={(activeTab ?? active) === key ? "page" : undefined}
          >
            <Icon size={21} strokeWidth={1.75} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

export function ProgressBar({
  value,
  label = "학습 진행률",
}: {
  value: number;
  label?: string;
}) {
  const percent = Math.max(0, Math.min(100, value));
  return (
    <div
      className="progress"
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(percent)}
    >
      <span style={{ width: percent + "%" }} />
    </div>
  );
}

export function TimeOptionCard({
  minutes,
  selected,
  onClick,
}: {
  minutes: number;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      className="time-option"
      aria-label={minutes === 3 ? "5분 미만" : minutes + "분"}
      aria-pressed={selected}
      onClick={onClick}
    >
      <strong>{minutes === 3 ? 5 : minutes}</strong>
      <small>{minutes === 3 ? "분 미만" : "분"}</small>
    </button>
  );
}

const studyEnvironments = [
  [VolumeX, "조용히 공부해야 해요"],
  [Headphones, "소리를 들을 수 있어요"],
  [Mic, "말하기 연습도 가능해요"],
] as const;

export function EnvironmentSelector({
  value,
  onChange,
}: {
  value: number;
  onChange: (i: number) => void;
}) {
  return (
    <fieldset className="environment">
      <legend>현재 어떤 환경인가요?</legend>
      {studyEnvironments.map(([Icon, label], i) => (
        <label key={label}>
          <input
            type="radio"
            name="study-environment"
            checked={value === i}
            onChange={() => onChange(i)}
          />
          <Icon size={17} />
          {label}
        </label>
      ))}
    </fieldset>
  );
}

export function LearningRecommendationCard({
  item,
  onStart,
  generating = false,
  onPersonal,
  onAlternative,
  onExplore,
}: {
  item: { skill: string; minutes: number } | null;
  onStart: () => void;
  generating?: boolean;
  onPersonal: () => void;
  onAlternative: () => void;
  onExplore: () => void;
}) {
  return (
    <section className="recommend-card">
      <div className="recommend-label">
        <Sparkles size={16} /> 지금 추천하는 학습
      </div>
      {item ? (
        <>
          <div className="recommend-copy" key={item.skill} aria-live="polite">
            <h2>{item.skill}</h2>
            <p className="meta">{item.minutes}분</p>
          </div>
          <div className="study-methods">
            <Button
              className="full-button"
              onClick={onStart}
              disabled={generating}
            >
              {generating ? "학습 준비 중…" : "AI 생성 학습"}
            </Button>
            <Button
              className="full-button"
              variant="outline"
              onClick={onPersonal}
            >
              개인자료 학습
            </Button>
          </div>
          <Button
            className="alternative"
            variant="ghost"
            onClick={onAlternative}
          >
            다른 학습 추천
          </Button>
        </>
      ) : (
        <>
          <p role="status">
            지금 조건에 맞는 학습이 없어요. 시간을 조금 늘리거나 환경을 바꿔
            보세요.
          </p>
          <Button variant="outline" onClick={onExplore}>
            라이브러리 둘러보기
          </Button>
        </>
      )}
    </section>
  );
}

export function LearningSessionHeader({
  position,
  total,
  onBack,
  onAdjust,
  expanded,
}: {
  position: number;
  total: number;
  onBack: () => void;
  onAdjust: () => void;
  expanded: boolean;
}) {
  return (
    <div className="session-header">
      <div className="between">
        <button className="icon-button" aria-label="뒤로 가기" onClick={onBack}>
          <ArrowLeft size={20} />
        </button>
        <span>
          활동 {position + 1} / {total}
        </span>
        <button
          className="icon-button"
          onClick={onAdjust}
          aria-label="남은 시간이 줄었어요"
          title="남은 시간 조정"
          aria-expanded={expanded}
        >
          <Clock3 size={20} />
        </button>
      </div>
      <ProgressBar value={(position / total) * 100} />
    </div>
  );
}

export function Flashcard({
  word,
  example,
  note,
  translation,
  language,
  visible,
  playing,
  saved,
  onToggle,
  onPlay,
  onSave,
}: {
  word: string;
  example: string;
  note: string;
  translation?: string;
  language: string;
  visible: boolean;
  playing: boolean;
  saved: boolean;
  onToggle: () => void;
  onPlay: () => void;
  onSave: () => void;
}) {
  const [meaning, ...details] = note.split(" · ");
  return (
    <section className="flashcard">
      <small>핵심 표현</small>
      <strong lang={language}>{word}</strong>
      {details.length > 0 && <small>{details.join(" · ")}</small>}
      {visible ? (
        <div className="flash-answer" aria-live="polite">
          <b>{meaning}</b>
          <p lang={language}>{example}</p>
          {translation && <p>{translation}</p>}
        </div>
      ) : (
        <p>이 단어의 의미를 떠올려 보세요.</p>
      )}
      <Button variant="outline" onClick={onToggle} aria-expanded={visible}>
        {visible ? "의미 숨기기" : "의미 확인하기"}
      </Button>
      <div className="flash-actions">
        <button
          className="icon-button"
          onClick={onPlay}
          aria-label={playing ? "음성 멈추기" : "발음 듣기"}
        >
          <Volume2 size={19} />
        </button>
        <button
          className="icon-button"
          onClick={onSave}
          aria-pressed={saved}
          aria-label={saved ? "단어장에 저장됨" : "단어장 저장"}
        >
          {saved ? <Check size={19} /> : <Bookmark size={19} />}
        </button>
      </div>
    </section>
  );
}

export function SettingsRow({
  icon: Icon,
  title,
  value,
  onClick,
}: {
  icon: LucideIcon;
  title: string;
  value?: string;
  onClick: () => void;
}) {
  return (
    <button className="settings-row" onClick={onClick}>
      <Icon size={20} />
      <span>{title}</span>
      {value && <small>{value}</small>}
      <ChevronRight size={17} />
    </button>
  );
}
