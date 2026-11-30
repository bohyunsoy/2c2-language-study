import type { Lang, Profile, Skill } from "./learning";

export const jlptLevels = ["N5", "N4", "N3", "N2", "N1"];
export const hskLevels = Array.from({ length: 9 }, (_, index) => `HSK ${index + 1}급`);
const cefr = ["A1", "A2", "B1", "B2", "C1", "C2"];
export const certificationGoal = "자격증 취득";

export const exams = {
  ja: { name: "JLPT", levels: jlptLevels },
  zh: { name: "HSK", levels: hskLevels },
  en: { name: "Cambridge English", levels: ["A2", "B1", "B2", "C1", "C2"] },
  fr: { name: "DELF / DALF", levels: cefr },
  es: { name: "DELE", levels: cefr },
} satisfies Record<Lang, { name: string; levels: string[] }>;

export function targetLevels(lang: Lang) {
  if (lang === "ja") return jlptLevels;
  if (lang === "zh") return hskLevels;
  return cefr;
}

export function levelOptions(lang: Lang) {
  return ["완전 초보", ...targetLevels(lang), "잘 모르겠어요"];
}

export function targetLevelFor(profile: Profile) {
  const levels = targetLevels(profile.lang);
  return [profile.targetLevel, examBlueprint(profile)?.level, profile.level]
    .find((level): level is string => level !== undefined && levels.includes(level))
    ?? levels[0];
}

export function normalizeProfile(profile: Profile): Profile {
  if (
    (profile.lang !== "ja" && profile.lang !== "zh") ||
    levelOptions(profile.lang).includes(profile.level)
  ) return profile;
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

export const hskExamples: Record<string, [string, string, string]> = {
  "HSK 1급": ["我叫小明。", "제 이름은 샤오밍입니다.", "叫"],
  "HSK 2급": ["今天下雨了，我们坐车去吧。", "오늘 비가 오니 차를 타고 갑시다.", "坐车"],
  "HSK 3급": ["虽然离家不远，我还是每天坐地铁上班。", "집에서 멀지 않지만 매일 지하철로 출근합니다.", "地铁"],
  "HSK 4급": ["为了节省时间，他决定提前在网上买票。", "시간을 아끼기 위해 그는 미리 온라인으로 표를 사기로 했습니다.", "提前"],
  "HSK 5급": ["这项调查表明，交通方式的选择与城市布局密切相关。", "이 조사는 교통수단 선택이 도시 구조와 밀접한 관련이 있음을 보여줍니다.", "布局"],
  "HSK 6급": ["尽管方案尚有争议，双方仍同意先进行小规模试点。", "계획에 여전히 논란이 있지만 양측은 우선 소규모 시범 사업을 진행하기로 했습니다.", "试点"],
  "HSK 7급": ["研究者试图厘清制度变迁与社会观念相互作用的机制。", "연구자들은 제도 변화와 사회적 관념이 상호작용하는 기제를 규명하려 합니다.", "厘清"],
  "HSK 8급": ["若忽视地方实践中的差异，统一的评估框架就可能掩盖政策的实际成效。", "현지 실천의 차이를 무시하면 통일된 평가 체계가 정책의 실제 성과를 가릴 수 있습니다.", "掩盖"],
  "HSK 9급": ["这种看似中立的叙述预设了单一的价值尺度，从而消解了历史经验的多重解释空间。", "겉보기에 중립적인 이 서술은 단일한 가치 척도를 전제함으로써 역사적 경험을 다양하게 해석할 여지를 없앱니다.", "预设"],
};

export const examReferences = {
  ja: "https://www.jlpt.jp/e/about/levelsummary.html",
  zh: "https://www.chinesetest.cn/",
  fr: "https://www.france-education-international.fr/diplome/delf-tout-public",
  en: "https://www.cambridgeenglish.org/exams-and-tests/qualifications/",
  es: "https://examenes.cervantes.es/es/dele/que-es",
};

const difficultyNotes: Record<string, string> = {
  A1: "자기소개와 익숙한 일상 표현",
  A2: "짧은 생활 정보, 일상 거래와 간단한 설명",
  B1: "익숙한 주제의 요지, 경험 설명과 이유 제시",
  B2: "비교적 복잡한 글, 주장과 근거, 관점 비교",
  C1: "긴 글과 함축, 글의 구조와 격식에 맞는 표현",
  C2: "복합 자료 종합, 미세한 의미 차이와 정확한 표현",
  N5: "기초 문자와 일상 표현, 천천히 말하는 짧은 대화",
  N4: "기초 문법과 일상 지문, 느린 대화의 핵심",
  N3: "일상 지문의 요지와 자연스러운 속도에 가까운 대화",
  N2: "폭넓은 주제의 논지와 자연스러운 속도의 대화",
  N1: "논리적·추상적 글, 함축과 복잡한 담화의 이해",
};

const examDifficulty: Partial<Record<Lang, Record<string, string>>> = {
  en: {
    A2: "A2 Key · 생활 표지와 공지, 짧은 메시지와 기본 대화",
    B1: "B1 Preliminary · 일상 글의 요지와 세부 정보, 이메일과 연결된 발화",
    B2: "B2 First · 논지 파악, 어휘·문법 문항과 문장 변환, 에세이와 사진 비교",
    C1: "C1 Advanced · 복잡한 텍스트의 함의, 문장 변환, 독자와 목적에 맞춘 글쓰기",
    C2: "C2 Proficiency · 의미의 미세한 차이, 복합 자료와 논증의 종합 및 평가",
  },
  fr: {
    A1: "DELF A1 · 짧은 공지의 기본 정보, 양식 작성과 자기소개",
    A2: "DELF A2 · 일상 안내와 메시지, 경험을 짧게 설명하기",
    B1: "DELF B1 · 익숙한 주제의 글과 대화, 의견을 이유와 함께 표현하기",
    B2: "DELF B2 · 주장과 근거 비교, 자신의 관점을 구조적으로 옹호하기",
    C1: "DALF C1 · 여러 문서의 요약과 종합, 구조화된 발표와 토론",
    C2: "DALF C2 · 자료의 통합 이해, 정교한 반론 및 목적과 독자에 맞는 표현",
  },
  es: {
    A1: "DELE A1 · 표지와 생활 안내의 핵심 정보, 기본 인사와 개인 정보",
    A2: "DELE A2 · 일상 메시지와 대화의 요구 파악, 익숙한 상황 설명",
    B1: "DELE B1 · 경험의 흐름 파악, 일상 문제에 의견과 이유 제시",
    B2: "DELE B2 · 글의 관점과 논거 구분, 대안을 비교하고 논증하기",
    C1: "DELE C1 · 격식과 관점이 다른 복합 자료, 함축과 문체 구분",
    C2: "DELE C2 · 여러 매체의 내용과 함의를 종합해 정밀하게 표현하기",
  },
};

export function difficultyFor(level: string, lang?: Lang) {
  return (
    (lang ? examDifficulty[lang]?.[level] : undefined) ??
    difficultyNotes[level] ??
    "기초 표현을 이해하고 짧은 문장을 구성하기"
  );
}

export function practiceLevel(profile: Profile) {
  const levels = targetLevels(profile.lang);
  if (profile.lang === "zh") return targetLevelFor(profile);
  const current = Math.max(0, levels.indexOf(profile.level));
  const target = levels.indexOf(examBlueprint(profile)?.level ?? "");
  return levels[target < 0 ? current : Math.min(current + 1, target)];
}
