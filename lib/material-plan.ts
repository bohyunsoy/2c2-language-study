import { todayProjectIds } from "./learning";
import type { Lang, Project, Skill, State } from "./learning";

type Step = readonly [title: string, instruction: string, skill: Skill, minutes: number, environment: number];
const watch = ["구간 보기", "원문 영상의 짧은 구간을 보고 상황을 파악하세요.", "듣기", 2, 1] as const;
const listen = ["다시 듣고 이해하기", "같은 구간을 다시 듣고 들리는 내용을 확인하세요.", "듣기", 3, 1] as const;
const shadow = ["구간 따라 말하기", "같은 구간을 재생하고 발음과 억양을 따라 해 보세요.", "말하기", 5, 2] as const;
const dictate = ["구간 받아쓰기", "들리는 대사를 메모장에 직접 받아써 보세요.", "작문", 5, 1] as const;
const subtitles = ["자막 켜고 보기", "자막을 켜고 놓친 표현과 받아쓴 내용을 비교하세요.", "듣기", 3, 1] as const;
const replay = ["다시 보기", "같은 구간을 자막 없이 다시 보고 이해한 내용을 점검하세요.", "듣기", 3, 1] as const;
const shadowWriting = ["따라 적으며 말하기", "원문의 대사를 직접 적고 발음과 억양을 따라 해 보세요.", "말하기", 7, 2] as const;
const words = ["어휘 정리하기", "원문에서 다시 보고 싶은 단어를 직접 골라 정리하세요.", "어휘", 5, 0] as const;
const sentences = ["문장 정리하기", "원문에서 기억하고 싶은 문장을 직접 기록하세요.", "작문", 5, 0] as const;
const scan = ["원문 훑어보기", "제목과 첫 구간을 보고 다룰 주제를 파악하세요.", "독해", 2, 0] as const;
const read = ["한 구간 읽기", "원문에서 짧은 구간을 정해 읽고 중심 내용을 확인하세요.", "독해", 5, 0] as const;
const grammar = ["문법 구조 확인하기", "교재의 설명과 예문을 비교하고 문장 구조를 확인하세요.", "문법", 5, 0] as const;
const exercise = ["교재 문제 풀기", "교재에서 문제를 골라 풀고 제공된 해설과 비교하세요.", "문법", 5, 0] as const;
const video = [watch, listen, shadow, dictate, subtitles, replay, shadowWriting, words, sentences];

export const materialSteps = {
  뉴스: [scan, read, words, sentences],
  "뉴스 영상": video,
  드라마: video,
  영화: video,
  영상: video,
  팟캐스트: [listen, shadow, dictate, words, sentences],
  문법교재: [scan, grammar, exercise, sentences],
  단어장: [scan, words, sentences],
  "시험대비 교재": [scan, exercise, read, words, sentences],
  교재: [scan, read, exercise, sentences],
  텍스트: [scan, read, words, sentences],
} satisfies Record<string, readonly Step[]>;

export type MaterialCategory = keyof typeof materialSteps;
export type MaterialPlan = {
  category: MaterialCategory;
  title?: string;
  durations: number[];
  order?: number[];
  origin: "ai" | "standard";
};
export const isCategory = (value: unknown): value is MaterialCategory =>
  typeof value === "string" && Object.hasOwn(materialSteps, value);

export function standardPlan(category: MaterialCategory, title?: string): MaterialPlan {
  return { category, title, durations: materialSteps[category].map((step) => step[3]), origin: "standard" };
}

export function materialProject(input: {
  id: string;
  title: string;
  lang: Lang;
  level: string;
  text: string;
  url?: string;
}, plan: MaterialPlan): Project {
  const { id, title, lang, level, text, url } = input;
  const steps = materialSteps[plan.category];
  const ordered = plan.order?.map((index) => steps[index]) ?? steps;
  return {
    id, title, lang, level, url,
    type: plan.category,
    topic: "나의 자료",
    source: url ? "링크" : "내 자료",
    goal: "원문으로 한 단계씩 학습하기",
    material: { text, origin: plan.origin },
    chunks: ordered.map(([title, instruction, skill, minutes, environment], i) => ({
      id: id + "-step-" + i,
      title,
      skill,
      environment,
      minutes: plan.durations[i] ?? minutes,
      requires: i ? [id + "-step-" + (i - 1)] : [],
      activities: [{ title, text: "", note: instruction }],
    })),
  };
}

export function todayRecommendations(projects: Project[], state: State, minutes: number, environment: number, day: string) {
  const ids = todayProjectIds(state, state.profile.lang, day);
  const completed = new Set(state.completed.map((item) => item.id));
  const next = ids.flatMap((id) => {
    const project = projects.find((item) => item.id === id);
    const chunk = project?.chunks.find((step) => !completed.has(step.id));
    return project && chunk ? [{ project, chunk }] : [];
  });
  const review = next.length > 0 && next.every(({ chunk }) => chunk.minutes > minutes);
  const items = next.filter(({ chunk }) =>
    chunk.environment <= environment && (review || chunk.minutes <= minutes),
  );
  if (!review) items.sort((a, b) => b.chunk.minutes - a.chunk.minutes);
  return { items, review };
}
