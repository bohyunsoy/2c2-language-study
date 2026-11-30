import type { StudyPlan } from "./adaptive-study";
import {
  examBlueprint,
  jlptExamples,
  hskExamples,
  targetLevels,
  normalizeProfile,
} from "./exams";

export const languages = {
  fr: "프랑스어",
  en: "영어",
  ja: "일본어",
  es: "스페인어",
  zh: "중국어",
} as const;
export type Lang = keyof typeof languages;
export const skills = [
  "어휘",
  "문법",
  "독해",
  "듣기",
  "말하기",
  "작문",
] as const;
export type Skill = (typeof skills)[number];
export const environments = ["조용히 공부", "소리 듣기 가능", "말하기 가능"];
export type Activity = {
  title: string;
  text: string;
  note: string;
  translation?: string;
  prompt?: string;
  answer?: string;
  choices?: string[];
  word?: string;
  audio?: boolean;
};
export type Chunk = {
  id: string;
  title: string;
  skill: Skill;
  minutes: number;
  environment: number;
  requires: string[];
  activities: Activity[];
};
export type Project = {
  id: string;
  title: string;
  type: string;
  topic: string;
  lang: Lang;
  level: string;
  source: string;
  url?: string;
  goal: string;
  chunks: Chunk[];
  material?: { text: string; origin: "ai" | "standard" };
};
export type Profile = {
  lang: Lang;
  level: string;
  goals: string[];
  examLevel?: string;
  targetLevel?: string;
  topics: string[];
  method: string;
  daily: number;
  patterns: string[];
  environment: number;
};
export type Session = {
  id: string;
  projectId: string;
  title: string;
  skill: Skill;
  minutes: number;
  date: string;
  seconds?: number;
  generated?: StudyPlan;
};
export type PersonalStudy = {
  id: string;
  projectId: string;
  title: string;
  lang: Lang;
  skill: Skill;
  elapsedMs: number;
  startedAt: number | null;
  budgetMinutes?: number;
};
export type PersonalResume = Pick<
  PersonalStudy,
  "projectId" | "title" | "lang" | "skill"
> & Partial<Pick<PersonalStudy, "id" | "elapsedMs" | "budgetMinutes">>;

type TodayProjects = { day: string; ids: string[] };
type LanguageMaterials = {
  projects: Project[];
  saved: string[];
  todayProjects?: TodayProjects;
};

export type Word = {
  id: string;
  chunkId?: string;
  term: string;
  meaning: string;
  example: string;
  source: string;
  added: string;
  last?: string;
  due: string;
  correct: number;
  attempts: number;
  streak: number;
};
export type State = {
  initialSetup?: "preferences" | "materials" | "complete";
  profile: Profile;
  studyLanguages?: Lang[];
  languageSettings?: Partial<
    Record<Lang, { profile: Profile }>
  >;
  personalStudy?: PersonalStudy;
  generatedDrafts?: Record<
    string,
    { plan: StudyPlan; chunk: Chunk; projectId: string }
  >;
  personalResume?: Partial<Record<Lang, PersonalResume>>;
  languageMaterials?: Partial<Record<Lang, LanguageMaterials>>;
  pausedByLanguage?: Partial<Record<Lang, string | null>>;
  active: string[];
  todayProjects?: TodayProjects;
  custom: Project[];
  saved: string[];
  completed: Session[];
  positions: Record<string, number>;
  words: Word[];
  environment: number;
  events: { name: string; date: string; data?: unknown }[];
  paused?: string;
  spentMs?: Record<string, number>;
  excluded?: string[];
  weights?: number[];
};
export const defaultProfile: Profile = {
  lang: "fr",
  level: "B1",
  goals: ["해외 뉴스 이해하기", "외국인과 자연스럽게 대화하기"],
  topics: ["경제 및 경영", "문화예술", "드라마"],
  method: "균형 잡힌 종합 학습",
  daily: 30,
  patterns: [],
  environment: 0,
};
export const initial: State = {
  profile: defaultProfile,
  active: [],
  custom: [],
  saved: [],
  completed: [],
  positions: {},
  words: [],
  environment: 0,
  events: [],
};
export const goals = [
  "드라마와 영화를 자막 없이 이해하기",
  "해외 뉴스 이해하기",
  "외국인과 자연스럽게 대화하기",
  "원서 읽기",
  "문법 체계적으로 공부하기",
  "어휘력 향상",
  "발음 및 억양 개선",
  "자격증 취득",
  "유학 및 교환학생 준비",
  "여행",
  "업무 및 비즈니스",
];
export const topics = [
  "영화",
  "드라마",
  "뉴스",
  "경제 및 경영",
  "문화예술",
  "패션",
  "음악",
  "여행",
  "스포츠",
  "정치 및 사회",
  "과학 및 기술",
  "일상생활",
  "문학",
  "인터뷰 및 팟캐스트",
];
export const methods = [
  "실제 콘텐츠 중심 학습",
  "문법 중심 학습",
  "어휘 중심 학습",
  "회화 중심 학습",
  "독해 중심 학습",
  "균형 잡힌 종합 학습",
];
export const patterns = [
  "통학 및 출퇴근",
  "수업 시작 전",
  "공강",
  "점심시간",
  "카페",
  "대기 시간",
  "자기 전",
  "기타",
];
export const frenchWords = [
  [
    "l’emploi",
    "고용",
    "L’emploi des jeunes progresse.",
    "엉플루아 · 남성 명사",
  ],
  [
    "les jeunes",
    "청년들",
    "Les jeunes cherchent un premier emploi.",
    "레 죈 · 복수 명사",
  ],
  [
    "progresser",
    "증가하다",
    "Le nombre d’apprentis continue de progresser.",
    "프로그레세 · 동사",
  ],
  [
    "le marché du travail",
    "노동 시장",
    "Ils entrent sur le marché du travail.",
    "르 마르셰 뒤 트라바이 · 명사구",
  ],
  [
    "un apprenti",
    "견습생",
    "Un apprenti partage son temps entre une école et une entreprise.",
    "앵나프렁티 · 남성 명사",
  ],
  [
    "l’entreprise",
    "기업",
    "L’entreprise propose des stages.",
    "렁트르프리즈 · 여성 명사",
  ],
  [
    "cependant",
    "그러나",
    "Cependant, des difficultés persistent.",
    "스펑당 · 부사",
  ],
  [
    "un défi",
    "도전 과제",
    "Le premier emploi reste un défi.",
    "앵 데피 · 남성 명사",
  ],
];
const stockTranslations: Record<string, string> = {
  "L’emploi des jeunes progresse.": "청년 고용이 늘고 있습니다.",
  "Les jeunes cherchent un premier emploi.":
    "청년들은 첫 일자리를 찾고 있습니다.",
  "Le nombre d’apprentis continue de progresser.":
    "견습생 수는 계속 늘고 있습니다.",
  "Ils entrent sur le marché du travail.": "그들은 노동 시장에 진입합니다.",
  "Un apprenti partage son temps entre une école et une entreprise.":
    "견습생은 학교와 기업에서 시간을 나누어 보냅니다.",
  "L’entreprise propose des stages.": "그 회사는 인턴십을 제공합니다.",
  "Cependant, des difficultés persistent.":
    "그러나 어려움은 여전히 남아 있습니다.",
  "Le premier emploi reste un défi.": "첫 취업은 여전히 도전 과제입니다.",

  "Many commuters take the train to work.":
    "많은 통근자가 기차를 타고 출근합니다.",
  "A reliable service can make daily travel easier.":
    "믿을 만한 교통 서비스는 일상적인 이동을 더 편리하게 해 줍니다.",
  "コーヒーを一つお願いします。": "커피 한 잔 부탁드립니다.",
  "店内でお召し上がりですか。": "매장에서 드시겠습니까?",
  "はい、そうです。": "네, 그렇습니다.",
  "¿Dónde está la estación?": "역은 어디에 있나요?",
  "Está cerca de la plaza.": "광장 근처에 있습니다.",
  "Siga todo recto.": "계속 직진하세요.",
  "Tu as retrouvé le carnet ?": "수첩을 찾았어?",
  "Je l’ai laissé au café hier.": "어제 카페에 두고 왔어.",
  "On peut y retourner ensemble.": "같이 다시 가 볼 수 있어.",
  "Bonjour, je voudrais un café, s’il vous plaît.":
    "안녕하세요, 커피 한 잔 부탁드립니다.",
  "Vous le prenez sur place ?": "여기서 드시나요?",
  "Oui, merci.": "네, 감사합니다.",
  "Quand je suis arrivé, il pleuvait.":
    "내가 도착했을 때 비가 내리고 있었습니다.",
  "J’ai ouvert la fenêtre parce que j’avais chaud.":
    "더워서 창문을 열었습니다.",
  "La Cigale, ayant chanté tout l’été, se trouva fort dépourvue quand la bise fut venue.":
    "여름 내내 노래한 매미는 찬바람이 불어오자 가진 것이 거의 없었습니다.",
  "Pas un seul petit morceau de mouche ou de vermisseau.":
    "파리나 작은 벌레 한 조각도 없었습니다.",
};

export function activityTranslation(activity: Activity) {
  return activity.translation ?? stockTranslations[activity.text.trim()];
}

const article =
  "L’emploi des jeunes progresse en France. Le nombre d’apprentis continue de progresser. Un apprenti partage son temps entre une école et une entreprise. Cependant, le premier emploi reste un défi.";
export function buildProject(
  id: string,
  title: string,
  type: string,
  topic: string,
  lang: Lang,
  level: string,
  body: string,
  source = "2C2 자체 제작 학습 예시",
  url?: string,
): Project {
  const sentences = body
    .match(/[^.!?。！？\n]+[.!?。！？]*/g)
    ?.map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 10) ?? [body];
  const vocab =
    id === "economy"
      ? frenchWords.map(([word, meaning, example, pronunciation]) => ({
          title: word,
          text: example,
          note: meaning + " · " + pronunciation,
          word,
          audio: true,
        }))
      : undefined;
  const first = sentences[0] ?? "";
  const chunks: Chunk[] = body.trim()
    ? [
        {
          id: id + "-v",
          title:
            id === "economy"
              ? "프랑스 뉴스 핵심 어휘 8개"
              : "핵심 표현 살펴보기",
          skill: "어휘",
          minutes: 5,
          environment: 0,
          requires: [],
          activities:
            vocab ??
            sentences.slice(0, 3).map((text) => ({
              title: "낯선 표현 찾기",
              text,
              note: "문맥을 읽고 기억할 표현과 의미를 메모해 보세요.",
              translation: stockTranslations[text],
              prompt: "표현과 의미를 적어 보세요.",
            })),
        },
        {
          id: id + "-h",
          title: "제목과 첫 문장 이해",
          skill: "독해",
          minutes: 3,
          environment: 0,
          requires: [],
          activities: [
            {
              title: "주제 짚어보기",
              text: first,
              note:
                id === "economy"
                  ? "프랑스에서 청년 고용이 증가하고 있습니다."
                  : "문장의 주어와 핵심 동사를 찾아 보세요.",
              prompt: "주제를 한국어로 적어 보세요.",
            },
          ],
        },
        {
          id: id + "-r",
          title:
            id === "economy" ? "프랑스 경제 뉴스 문단 읽기" : "문단별 독해",
          skill: "독해",
          minutes: 10,
          environment: 0,
          requires: [id + "-v"],
          activities: sentences.map((text, index) => ({
            title: "문장 " + (index + 1),
            text,
            note:
              id === "economy"
                ? ([
                    "프랑스에서 청년 고용이 증가하고 있습니다.",
                    "견습생의 수가 계속 증가하고 있습니다.",
                    "견습생은 학교와 기업에서 시간을 나누어 보냅니다.",
                    "그러나 첫 취업은 여전히 도전 과제입니다.",
                  ][index] ?? "")
                : "핵심 정보와 앞 문장과의 관계를 찾아 보세요.",
            prompt: "이 문장의 핵심을 한 줄로 정리해 보세요.",
          })),
        },
        {
          id: id + "-g",
          title:
            id === "economy"
              ? "뉴스 속 문법 · continuer de"
              : "문장 구조와 문법",
          skill: "문법",
          minutes: 7,
          environment: 0,
          requires: [],
          activities: [
            {
              title: "구조 분석",
              text: id === "economy" ? sentences[1] : first,
              note:
                id === "economy"
                  ? "continuer de + 동사원형은 어떤 행동을 계속한다는 뜻이에요. continuer는 주어에 맞춰 활용하고 뒤 동사는 원형을 씁니다."
                  : "주어, 동사, 목적어 또는 보어를 구분해 보세요.",
              prompt:
                id === "economy"
                  ? "Le nombre continue ___ progresser."
                  : "주어와 동사를 적어 보세요.",
              answer: id === "economy" ? "de" : undefined,
            },
            {
              title: "직접 적용",
              text:
                id === "economy"
                  ? "Elle continue de travailler."
                  : "원문의 구조를 다른 상황에 적용해 보세요.",
              note:
                id === "economy"
                  ? "Elle continue de travaille → travailler를 사용해야 해요."
                  : "바꾼 문장에서도 시제와 연결 표현을 확인해 보세요.",
              prompt: "같은 구조로 문장을 하나 써 보세요.",
            },
          ],
        },
        {
          id: id + "-l",
          title: "핵심 문장 듣고 받아쓰기",
          skill: "듣기",
          minutes: 5,
          environment: 1,
          requires: [],
          activities: sentences.slice(0, 3).map((text) => ({
            title: "받아쓰기",
            text,
            note: "음성을 듣고 원문과 대조해 보세요.",
            prompt: "들은 문장을 입력하세요.",
            answer: text,
            audio: true,
          })),
        },
        {
          id: id + "-s",
          title: "핵심 표현으로 의견 말하기",
          skill: "말하기",
          minutes: 10,
          environment: 2,
          requires: [],
          activities: [
            {
              title: "대화 연습",
              text: first,
              note: "원문의 주제에 대해 의견 한 문장과 이유 한 문장을 말해 보세요.",
              prompt: "답변을 말하거나 입력하세요.",
              audio: true,
            },
          ],
        },
        {
          id: id + "-w",
          title: "내용 요약과 의견 쓰기",
          skill: "작문",
          minutes: 15,
          environment: 0,
          requires: [id + "-h"],
          activities: [
            {
              title: "두 문장 요약",
              text: body,
              note: "첫 문장은 핵심 내용, 둘째 문장은 근거를 담아 보세요.",
              prompt: "요약을 적어 보세요.",
            },
            {
              title: "의견 표현",
              text: first,
              note: "의견에 이유나 예시를 한 가지 덧붙여 보세요.",
              prompt: "의견을 적고 첨삭을 받아 보세요.",
            },
          ],
        },
        {
          id: id + "-deep",
          title: "읽기부터 의견 표현까지",
          skill: "작문",
          minutes: 30,
          environment: 0,
          requires: [id + "-v", id + "-h"],
          activities: [
            {
              title: "종합 학습",
              text: body,
              note: "전체 글을 읽고 핵심 내용과 근거를 정리한 뒤 자신의 의견을 적어 보세요.",
              prompt: "요약과 의견을 각각 한 문단으로 작성하세요.",
            },
          ],
        },
      ]
    : [];
  return {
    id,
    title,
    type,
    topic,
    lang,
    level,
    source,
    url,
    goal: title + "에 필요한 표현을 이해하고 응용하기",
    chunks,
  };
}
const grammarProject = buildProject(
  "grammar",
  "프랑스어 문법 체계화",
  "문법",
  "문법",
  "fr",
  "B1",
  "Quand je suis arrivé, il pleuvait. J’ai ouvert la fenêtre parce que j’avais chaud.",
);
grammarProject.chunks = [
  {
    id: "grammar-past",
    title: "복합과거와 반과거",
    skill: "문법",
    minutes: 5,
    environment: 0,
    requires: [],
    activities: [
      {
        title: "사건과 배경 구분하기",
        text: "Quand je suis arrivé, il pleuvait.",
        note: "je suis arrivé는 완료된 도착 사건을, il pleuvait는 그때 이어지고 있던 날씨를 표현합니다. 도착 사건에는 복합과거를, 배경 묘사에는 반과거를 씁니다.",
        prompt: "il pleuvait의 시제를 한국어로 쓰세요.",
        answer: "반과거",
      },
      {
        title: "직접 쓰기",
        text: "J’ai ouvert la fenêtre parce que j’avais chaud.",
        note: "J’ai ouvert는 일어난 사건이고 j’avais chaud는 당시의 상태입니다.",
        prompt: "복합과거로 한 가지 행동을, 반과거로 당시의 상황을 표현하세요.",
      },
    ],
  },
  {
    id: "grammar-relative",
    title: "관계대명사 qui와 que",
    skill: "문법",
    minutes: 7,
    environment: 0,
    requires: [],
    activities: [
      {
        title: "주어 자리는 qui",
        text: "Je connais la personne qui parle.",
        note: "qui는 뒤 절에서 parle의 주어가 됩니다. que는 뒤 절에서 목적어 역할을 합니다. le livre que je lis에서는 je가 주어입니다.",
        prompt: "Voici le livre ___ je lis. 빈칸을 채우세요.",
        answer: "que",
      },
    ],
  },
  {
    id: "grammar-conditional",
    title: "조건법으로 정중하게 부탁하기",
    skill: "말하기",
    minutes: 5,
    environment: 2,
    requires: [],
    activities: [
      {
        title: "정중한 주문",
        text: "Je voudrais un café, s’il vous plaît.",
        note: "voudrais는 vouloir의 조건법 현재 1인칭 단수형입니다. 주문할 때 공손하게 요청할 수 있어요.",
        prompt: "같은 구조로 차를 주문해 보세요.",
        audio: true,
      },
    ],
  },
  {
    id: "grammar-subjunctive",
    title: "접속법으로 필요성 표현하기",
    skill: "문법",
    minutes: 7,
    environment: 0,
    requires: [],
    activities: [
      {
        title: "il faut que",
        text: "Il faut que tu viennes demain.",
        note: "필요성을 나타내는 il faut que 뒤에는 접속법이 옵니다. venir의 접속법 tu형은 viennes입니다.",
        prompt: "Il faut que tu ___ demain. 빈칸을 채우세요.",
        answer: "viennes",
      },
    ],
  },
  {
    id: "grammar-use",
    title: "문법을 연결해 짧은 문장 쓰기",
    skill: "작문",
    minutes: 10,
    environment: 0,
    requires: ["grammar-past", "grammar-relative"],
    activities: [
      {
        title: "어제의 상황 설명",
        text: "J’ai rencontré une amie qui habitait à Lyon.",
        note: "완료된 사건, 배경, 설명을 잇는 관계대명사가 각각 어떤 역할을 하는지 살펴보세요.",
        prompt: "어제 일어난 일과 당시 상황을 두 문장으로 쓰세요.",
      },
    ],
  },
];
export const catalog = [
  buildProject(
    "economy",
    "프랑스 경제 뉴스 이해",
    "뉴스",
    "경제 및 경영",
    "fr",
    "B1",
    article,
  ),
  buildProject(
    "drama",
    "프랑스 드라마 장면 이해",
    "드라마",
    "드라마",
    "fr",
    "B1",
    "Tu as retrouvé le carnet ? Je l’ai laissé au café hier. On peut y retourner ensemble.",
  ),
  grammarProject,
  buildProject(
    "cafe",
    "일상 프랑스어 회화",
    "회화",
    "일상생활",
    "fr",
    "A2",
    "Bonjour, je voudrais un café, s’il vous plaît. Vous le prenez sur place ? Oui, merci.",
  ),
  buildProject(
    "fable",
    "La Cigale et la Fourmi",
    "문학",
    "문학",
    "fr",
    "B1",
    "La Cigale, ayant chanté tout l’été, se trouva fort dépourvue quand la bise fut venue. Pas un seul petit morceau de mouche ou de vermisseau.",
    "Jean de La Fontaine · 퍼블릭 도메인 발췌",
    "https://fr.wikisource.org/wiki/La_Cigale_et_la_Fourmi",
  ),
  buildProject(
    "english",
    "도시의 일상과 대중교통",
    "뉴스",
    "일상생활",
    "en",
    "B1",
    "Many commuters take the train to work. A reliable service can make daily travel easier.",
  ),
  buildProject(
    "japanese",
    "카페에서 주문하기",
    "회화",
    "일상생활",
    "ja",
    "N5",
    "コーヒーを一つお願いします。店内でお召し上がりですか。はい、そうです。",
  ),
  buildProject(
    "spanish",
    "여행지에서 길 묻기",
    "회화",
    "여행",
    "es",
    "A2",
    "¿Dónde está la estación? Está cerca de la plaza. Siga todo recto.",
  ),
];
export function examProject(profile: Profile): Project | null {
  const exam = examBlueprint(profile);
  if (!exam) return null;
  const id = "exam-" + profile.lang + "-" + exam.level;
  const sample: [string, string, string] =
    profile.lang === "ja"
      ? jlptExamples[exam.level]
      : profile.lang === "zh"
        ? hskExamples[exam.level]
        : profile.lang === "fr"
        ? ["Je l’ai laissé au café hier.", "어제 카페에 두고 왔어요.", "café"]
        : profile.lang === "en"
          ? [
              "Many commuters take the train to work.",
              "많은 통근자가 기차로 출근합니다.",
              "train",
            ]
          : ["Está cerca de la plaza.", "광장 근처에 있습니다.", "plaza"];
  const [text, translation, keyword] = sample;
  const distractors = Object.entries(jlptExamples)
    .filter(([level]) => level !== exam.level)
    .slice(0, 2)
    .map(([, example]) => example);
  const grammar = (
    {
      N5: ["まで", "도달 지점"],
      N4: ["ので", "이유"],
      N3: ["ため", "원인"],
      N2: ["とはいえ", "양보"],
      N1: ["ないことには", "필수 조건"],
    } as Record<string, [string, string]>
  )[exam.level];
  const choices = (
    answer: string,
    alternatives: string[],
    position: number,
  ) => [
    ...alternatives.slice(0, position),
    answer,
    ...alternatives.slice(position),
  ];
  const questionFor = (skill: Skill): Partial<Activity> =>
    profile.lang === "ja" && skill === "어휘"
      ? {
          text: text.replace(keyword, "＿＿"),
          prompt: "빈칸에 들어갈 표현을 고르세요.",
          answer: keyword,
          choices: choices(
            keyword,
            distractors.map((item) => item[2]),
            1,
          ),
        }
      : profile.lang === "ja" && skill === "문법" && grammar
        ? {
            prompt: grammar[0] + "이 문장에서 나타내는 의미를 고르세요.",
            answer: grammar[1],
            choices: choices(grammar[1], ["비교", "예시"], 2),
            note:
              grammar[0] +
              "은(는) 이 문장에서 " +
              grammar[1] +
              "을(를) 나타냅니다.",
          }
        : profile.lang === "ja" && (skill === "독해" || skill === "듣기")
          ? {
              prompt:
                skill === "독해"
                  ? "글의 내용과 일치하는 것을 고르세요."
                  : "들은 내용과 일치하는 것을 고르세요.",
              answer: translation,
              choices: choices(
                translation,
                distractors.map((item) => item[1]),
                skill === "독해" ? 0 : 2,
              ),
            }
          : {};
  return {
    id,
    title: (profile.lang === "zh" ? exam.level : exam.name + " " + exam.level) + " 준비",
    lang: profile.lang,
    level: exam.level,
    type: "자격증",
    topic: "시험 대비",
    source: "2C2 자체 제작 시험 유형 연습",
    goal: exam.tasks.map(([, title]) => title).join(" · "),
    chunks: exam.tasks.map(([skill, title], i) => ({
      id: id + "-" + i,
      title,
      skill,
      minutes: skill === "작문" ? 10 : skill === "어휘" ? 3 : 5,
      environment: skill === "말하기" ? 2 : skill === "듣기" ? 1 : 0,
      requires: [],
      activities: [
        {
          title,
          text,
          translation,
          audio: skill === "듣기",
          note:
            skill === "문법"
              ? "주절과 종속절의 관계 및 연결 표현을 살펴보세요."
              : translation,
          prompt:
            skill === "작문"
              ? "같은 상황을 설명하는 메시지를 대상 언어로 작성하세요."
              : skill === "말하기"
                ? "같은 상황에서 자신의 선택과 이유를 말해 보세요."
                : skill === "문법"
                  ? "문장을 의미 단위로 나누고 연결 표현의 역할을 설명하세요."
                  : skill === "어휘"
                    ? "빈칸에 들어갈 표현을 적어 보세요."
                    : "이 문장의 핵심 내용을 한국어로 적어 보세요.",
          ...questionFor(skill),
        },
      ],
    })),
  };
}

export function materialsFor(state: State, lang: Lang): LanguageMaterials {
  const stored = state.languageMaterials?.[lang];
  if (stored) return stored;
  const projects = state.custom.filter((project) => project.lang === lang);
  const ids = new Set(projects.map((project) => project.id));
  const today = state.todayProjects;
  return {
    projects,
    saved: state.saved.filter((id) => ids.has(id)),
    todayProjects: today && {
      day: today.day,
      ids: today.ids.filter((id) => ids.has(id)),
    },
  };
}

export function migrateLanguageMaterials(state: State): State {
  if (!state.custom.length && !state.saved.length && !state.todayProjects)
    return state;
  return {
    ...state,
    languageMaterials: Object.fromEntries(
      (Object.keys(languages) as Lang[]).map((lang) => [lang, materialsFor(state, lang)]),
    ),
    custom: [],
    saved: [],
    todayProjects: undefined,
  };
}

export function updateLanguageMaterials(
  state: State,
  lang: Lang,
  update: (data: LanguageMaterials) => LanguageMaterials,
): State {
  const migrated = migrateLanguageMaterials(state);
  return {
    ...migrated,
    languageMaterials: {
      ...migrated.languageMaterials,
      [lang]: update(materialsFor(migrated, lang)),
    },
  };
}

export function todayProjectIds(state: State, lang: Lang, day: string) {
  const today = state.languageMaterials?.[lang]?.todayProjects ?? state.todayProjects;
  return today?.day === day ? today.ids : [];
}

export function projectsFor(state: State) {
  const exam = examProject(state.profile);
  return [...(exam ? [exam] : []), ...catalog, ...materialsFor(state, state.profile.lang).projects].filter(
    (p) => p.lang === state.profile.lang,
  );
}
export function projectProgress(project: Project, state: State) {
  const required = project.chunks.filter((c) => !c.id.endsWith("-deep"));
  return required.length
    ? Math.round(
        (required.filter((c) => state.completed.some((s) => s.id === c.id))
          .length /
          required.length) *
          100,
      )
    : 0;
}
export function recommend(state: State, minutes: number, environment: number) {
  const done = new Set(state.completed.map((s) => s.id));
  const recent = state.completed.filter(
    (s) => Date.now() - Date.parse(s.date) < 7 * 86400000,
  );
  const targets =
    state.weights ??
    skills.map((skill) =>
      state.profile.method.startsWith(skill) ||
      (skill === "말하기" && state.profile.method.startsWith("회화"))
        ? 25
        : 15,
    );
  const projectList = projectsFor(state);
  const active = state.active.length
    ? state.active
    : projectList
        .filter((p) => !state.excluded?.includes(p.id))
        .slice(0, 1)
        .map((p) => p.id);
  return projectList
    .filter((p) => p.chunks.length)
    .flatMap((project) =>
      project.chunks
        .filter(
          (chunk) =>
            !done.has(chunk.id) &&
            chunk.environment <= environment &&
            chunk.minutes <= minutes &&
            chunk.requires.every((id) => done.has(id)),
        )
        .map((chunk, index) => {
          const scale = ["완전 초보", ...targetLevels(state.profile.lang)];
          const levelDistance = Math.abs(
            Math.max(0, scale.indexOf(project.level)) -
              Math.max(0, scale.indexOf(state.profile.level)),
          );
          const skillMinutes = recent
            .filter((s) => s.skill === chunk.skill)
            .reduce((a, s) => a + s.minutes, 0);
          const score =
            (pausedChunkId(state, project.lang) === chunk.id ? 100 : 0) +
            (project.type === "자격증" ? 60 : 0) +
            (active.includes(project.id) ? 30 : 0) +
            (state.profile.topics.includes(project.topic) ? 5 : 0) +
            (state.profile.goals.some((g) => g.includes(project.type))
              ? 4
              : 0) -
            levelDistance * 4 +
            (chunk.requires.length ? 8 : 0) +
            Math.min(12, targets[skills.indexOf(chunk.skill)] / 3) -
            Math.min(8, skillMinutes / 2) -
            Math.abs(minutes - chunk.minutes) -
            index * 0.25;
          return { project, chunk, score };
        }),
    )
    .sort((a, b) => b.score - a.score);
}
export function reviewWord(
  word: Word,
  correct: boolean,
  now = new Date(),
): Word {
  const streak = correct ? word.streak + 1 : 0;
  const days = correct ? [1, 3, 7, 14, 30, 60][Math.min(streak - 1, 5)] : 0;
  return {
    ...word,
    last: now.toISOString(),
    due: new Date(+now + (days ? days * 86400000 : 600000)).toISOString(),
    streak,
    attempts: word.attempts + 1,
    correct: word.correct + Number(correct),
  };
}
export function replan(chunk: Chunk, position: number, minutes: number) {
  return Math.min(
    chunk.activities.length,
    position +
      Math.max(
        1,
        Math.floor(minutes / (chunk.minutes / chunk.activities.length)),
      ),
  );
}
export function complete(
  state: State,
  project: Project,
  chunk: Chunk,
  minutes: number,
  date = new Date().toISOString(),
  metrics?: { seconds: number; generated?: StudyPlan },
): State {
  if (state.completed.some((s) => s.id === chunk.id)) return state;
  const words = chunk.activities
    .filter(
      (a) => a.word && !state.words.some((w) => w.id === project.id + a.word),
    )
    .map((a) => ({
      id: project.id + a.word,
      term: a.word!,
      meaning: a.note,
      example: a.text,
      source: project.title,
      added: date,
      due: date,
      correct: 0,
      attempts: 0,
      streak: 0,
    }));
  const pausedByLanguage = { ...state.pausedByLanguage };
  if (pausedChunkId(state, project.lang) === chunk.id)
    pausedByLanguage[project.lang] = null;
  const spentMs = { ...state.spentMs };
  delete spentMs[chunk.id];
  return {
    ...state,
    pausedByLanguage,
    spentMs,
    completed: [
      ...state.completed,
      {
        id: chunk.id,
        projectId: project.id,
        title: chunk.title,
        skill: chunk.skill,
        minutes,
        date,
        ...metrics,
      },
    ],
    words: [...state.words, ...words],
    paused: state.paused === chunk.id ? undefined : state.paused,
    positions: { ...state.positions, [chunk.id]: chunk.activities.length },
  };
}

export function pausedChunkId(state: State, lang: Lang) {
  const paused = state.pausedByLanguage?.[lang];
  return paused === undefined ? state.paused : paused;
}

export function personalElapsed(study: PersonalStudy, now: number) {
  return (
    study.elapsedMs +
    (study.startedAt === null ? 0 : Math.max(0, now - study.startedAt))
  );
}

export function defaultLevelFor(lang: Lang) {
  return lang === "ja" || lang === "zh" ? targetLevels(lang)[0] : defaultProfile.level;
}

export function switchStudyLanguage(state: State, lang: Lang): State {
  if (state.profile.lang === lang) return state;
  const saved = state.languageSettings?.[lang];
  return {
    ...state,
    profile: normalizeProfile(
      saved?.profile ?? {
        ...defaultProfile,
        lang,
        level: defaultLevelFor(lang),
      },
    ),
    environment: saved?.profile.environment ?? defaultProfile.environment,
    languageSettings: {
      ...state.languageSettings,
      [state.profile.lang]: { profile: state.profile },
    },
  };
}
