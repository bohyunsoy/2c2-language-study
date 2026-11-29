import type { Lang, Profile, Skill } from "./learning";

export const jlptLevels = ["N5", "N4", "N3", "N2", "N1"];
const cefr = ["A1", "A2", "B1", "B2", "C1", "C2"];
export const certificationGoal = "자격증 취득";

export const exams = {
  ja: { name: "JLPT", levels: jlptLevels },
  en: { name: "Cambridge English", levels: ["A2", "B1", "B2", "C1", "C2"] },
  fr: { name: "DELF / DALF", levels: cefr },
  es: { name: "DELE", levels: cefr },
} satisfies Record<Lang, { name: string; levels: string[] }>;

export function levelOptions(lang: Lang) {
  return ["완전 초보", ...(lang === "ja" ? jlptLevels : cefr), "잘 모르겠어요"];
}

export function normalizeProfile(profile: Profile): Profile {
  if (profile.lang !== "ja" || levelOptions("ja").includes(profile.level))
    return profile;
  // CEFR and JLPT measure different skills; require the learner to choose a JLPT level.
  return { ...profile, level: "잘 모르겠어요" };
}

export function examBlueprint(profile: Profile) {
  const exam = exams[profile.lang];
  const level = profile.examLevel;
  if (
    !profile.goals.includes(certificationGoal) ||
    !level ||
    !exam.levels.includes(level)
  )
    return null;
  const name =
    profile.lang === "fr"
      ? level.startsWith("C")
        ? "DALF"
        : "DELF"
      : exam.name;
  const stage = exam.levels.indexOf(level);
  const advanced = stage >= (profile.lang === "en" ? 2 : 3);
  const tasks: [Skill, string][] =
    profile.lang === "ja"
      ? [
          ["어휘", "문자·어휘 선택형"],
          ["문법", "문장 문법과 어순"],
          ["독해", stage >= 2 ? "글의 요지와 정보 검색" : "짧은 글 내용 이해"],
          ["듣기", "발화 의도와 상황 파악"],
        ]
      : [
          [
            "독해",
            profile.lang === "en" && advanced
              ? "Reading and Use of English"
              : "읽기 지문 이해",
          ],
          ...(profile.lang === "en" && advanced
            ? [["문법", "Use of English 문장 변환"] as [Skill, string]]
            : []),
          ["듣기", "듣기 자료의 핵심 정보 찾기"],
          [
            "작문",
            advanced ? "근거를 포함한 글쓰기" : "상황에 맞는 짧은 메시지",
          ],
          ["말하기", advanced ? "주장과 근거를 말하기" : "상황별 말하기"],
        ];
  return { name, level, tasks };
}

export const jlptExamples: Record<string, [string, string, string]> = {
  N5: ["駅まで歩きます。", "역까지 걸어갑니다.", "駅"],
  N4: [
    "雨が降りそうなので、傘を持っていきます。",
    "비가 올 것 같아서 우산을 가지고 갑니다.",
    "傘",
  ],
  N3: [
    "電車が遅れたため、会議に間に合いませんでした。",
    "전철이 늦어서 회의에 제시간에 도착하지 못했습니다.",
    "会議",
  ],
  N2: [
    "忙しいとはいえ、連絡ぐらいはできたはずだ。",
    "바쁘다고는 해도 연락 정도는 할 수 있었을 것이다.",
    "連絡",
  ],
  N1: [
    "制度を見直さないことには、根本的な解決には至らない。",
    "제도를 재검토하지 않고서는 근본적인 해결에 이르지 못한다.",
    "制度",
  ],
};
