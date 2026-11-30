import {
  difficultyFor,
  examBlueprint,
  jlptExamples,
  hskExamples,
  practiceLevel,
} from "./exams";
import {
  examProject,
  type Activity,
  type Chunk,
  type Lang,
  type Profile,
  type Session,
} from "./learning";

export type StudyPlan = {
  budgetMinutes: number;
  activityCount: number;
  practiceLevel: string;
  fasterPace: boolean;
  paceKey: string;
};

const banks: Record<Exclude<Lang, "ja" | "zh">, [string, string][]> = {
  en: [
    ["I live near the station.", "저는 역 근처에 삽니다."],
    [
      "The library closes early on Fridays.",
      "도서관은 금요일마다 일찍 닫습니다.",
    ],
    [
      "I joined the project because I wanted to meet new people.",
      "새로운 사람들을 만나고 싶어서 프로젝트에 참여했습니다.",
    ],
    [
      "Although rents have risen, the council argues that the benefits outweigh the costs.",
      "임대료가 올랐지만 시의회는 혜택이 비용보다 크다고 주장합니다.",
    ],
    [
      "The proposal rests on the assumption that residents will accept a gradual transition.",
      "그 제안은 주민들이 점진적 전환을 받아들일 것이라는 가정에 기반합니다.",
    ],
    [
      "The apparent consensus masks a deeper disagreement over whose interests the policy serves.",
      "겉으로 드러난 합의는 그 정책이 누구의 이익에 기여하는지에 관한 더 깊은 의견 차이를 가립니다.",
    ],
  ],
  fr: [
    ["Je cherche la gare.", "저는 역을 찾고 있습니다."],
    [
      "La bibliothèque ferme tôt le vendredi.",
      "도서관은 금요일에 일찍 닫습니다.",
    ],
    [
      "J’ai participé au projet parce que je voulais rencontrer de nouvelles personnes.",
      "새로운 사람들을 만나고 싶어서 프로젝트에 참여했습니다.",
    ],
    [
      "Bien que les loyers aient augmenté, la mairie estime que les avantages l’emportent sur les coûts.",
      "임대료가 올랐지만 시청은 이점이 비용보다 크다고 봅니다.",
    ],
    [
      "La proposition repose sur l’hypothèse que les habitants accepteront une transition progressive.",
      "그 제안은 주민들이 점진적인 전환을 받아들일 것이라는 가정에 기반합니다.",
    ],
    [
      "Ce consensus apparent masque un désaccord de fond sur les intérêts que sert la réforme.",
      "겉으로 드러난 합의는 개혁이 누구의 이익에 기여하는지에 관한 근본적 의견 차이를 가립니다.",
    ],
  ],
  es: [
    ["Vivo cerca de la estación.", "저는 역 근처에 삽니다."],
    [
      "La biblioteca cierra temprano los viernes.",
      "도서관은 금요일마다 일찍 닫습니다.",
    ],
    [
      "Me apunté al proyecto porque quería conocer a gente nueva.",
      "새로운 사람들을 만나고 싶어서 프로젝트에 참여했습니다.",
    ],
    [
      "Aunque han subido los alquileres, el ayuntamiento sostiene que los beneficios superan los costes.",
      "임대료가 올랐지만 시청은 이점이 비용보다 크다고 주장합니다.",
    ],
    [
      "La propuesta parte del supuesto de que los vecinos aceptarán una transición gradual.",
      "그 제안은 주민들이 점진적 전환을 받아들일 것이라는 가정에 기반합니다.",
    ],
    [
      "El aparente consenso encubre una discrepancia de fondo sobre los intereses a los que sirve la reforma.",
      "겉으로 드러난 합의는 개혁이 누구의 이익에 기여하는지에 관한 근본적 의견 차이를 가립니다.",
    ],
  ],
};

export function planStudy(
  profile: Profile,
  chunk: Chunk,
  minutes: number,
  sessions: Session[],
): StudyPlan {
  const budgetMinutes = Math.min(180, Math.max(1, Math.round(minutes)));
  const level = practiceLevel(profile);
  const paceKey = [
    profile.lang,
    profile.level,
    profile.lang === "zh" ? level : (examBlueprint(profile)?.level ?? ""),
    chunk.skill,
  ].join(":");
  const recent = sessions
    .filter(
      (s) =>
        s.generated?.paceKey === paceKey &&
        s.seconds !== undefined &&
        s.seconds >= (s.generated?.activityCount ?? 1) * 2,
    )
    .slice(-5);
  const fasterPace =
    recent.filter((s) => s.seconds! < s.generated!.budgetMinutes * 60 * 0.6)
      .length >= 2;
  const rate =
    chunk.skill === "어휘"
      ? 1.6
      : chunk.skill === "말하기" || chunk.skill === "작문"
        ? 0.27
        : 0.4;
  const baseline = Math.max(1, Math.round(budgetMinutes * rate));
  return {
    budgetMinutes,
    activityCount: Math.min(20, Math.ceil(baseline * (fasterPace ? 1.35 : 1))),
    practiceLevel: level,
    fasterPace,
    paceKey,
  };
}

export function demoActivities(
  profile: Profile,
  chunk: Chunk,
  plan: StudyPlan,
  sourceLevel: string,
): Activity[] {
  const useLeveled =
    !!examBlueprint(profile) || plan.practiceLevel !== sourceLevel;
  const examSample =
    profile.lang === "ja" && examBlueprint(profile)
      ? examProject({ ...profile, examLevel: plan.practiceLevel })?.chunks.find(
          (item) => item.skill === chunk.skill,
        )
      : undefined;
  const base = (
    examSample?.activities ?? (useLeveled ? [] : chunk.activities)
  ).slice(0, plan.activityCount);
  const sample =
    profile.lang === "ja"
      ? jlptExamples[plan.practiceLevel]
      : profile.lang === "zh"
        ? hskExamples[plan.practiceLevel]
        : banks[profile.lang][
          ["A1", "A2", "B1", "B2", "C1", "C2"].indexOf(plan.practiceLevel)
        ];
  const [text, translation] = sample;
  const prompts = {
    어휘: [
      "핵심 표현의 뜻을 적어 보세요.",
      "대상 표현을 비슷한 말로 바꿔 보세요.",
      "대상 표현을 넣어 새 문장을 만들어 보세요.",
    ],
    문법: [
      "주어와 서술어를 찾아 보세요.",
      "시제나 연결 표현이 하는 일을 설명해 보세요.",
      "주어 또는 시간을 바꿔 문장을 다시 써 보세요.",
    ],
    독해: [
      "한 문장으로 요약하세요.",
      "글에 나온 세부 정보를 찾아 보세요.",
      "글의 어조나 핵심 단서를 설명해 보세요.",
    ],
    듣기: [
      "들은 문장을 받아쓰세요.",
      "핵심 표현을 듣고 적으세요.",
      "발화의 의도나 내용을 요약하세요.",
    ],
    말하기: [
      "문장과 비슷한 상황을 말로 설명하세요.",
      "다른 사람의 관점에서 답해 보세요.",
      "자신의 의견과 이유를 말해 보세요.",
    ],
    작문: [
      "비슷한 상황을 한 문장으로 써 보세요.",
      "표현을 바꿔 자신만의 문장을 쓰세요.",
      "상황과 이유를 짧은 글로 써 보세요.",
    ],
  }[chunk.skill];
  while (base.length < plan.activityCount) {
    const i = base.length;
    const prompt = prompts[i % prompts.length];
    const angle = ["핵심 파악", "표현 확인", "실전 적용", "다시 점검"][
      Math.floor(i / prompts.length) % 4
    ];
    base.push({
      title: angle + " " + (i + 1),
      text,
      translation,
      note: difficultyFor(plan.practiceLevel, profile.lang),
      prompt,
      ...(chunk.skill === "듣기"
        ? { audio: true, ...(prompt === prompts[0] ? { answer: text } : {}) }
        : {}),
    });
  }
  return base;
}
