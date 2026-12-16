import { applyMindEvents, type Contact, type MindEvent, type MindEvents } from './mindEvents.ts';
import { expandLessons, firstContact } from './mindPeriods.ts';
import { bodyForm, specialization, creatureHabitat } from '../morphology.ts';
import type { World } from '../world.ts';
import type { Population } from './types.ts';

export const faculties = ['Интеллект', 'Коммуникация', 'Сплочённость', 'Культура'];
export const target = 50;
export const lessons = [
  'Помогает проверять догадки и находить новые способы добыть пищу.',
  'Позволяет объяснять замысел тем, кто не видел события.',
  'Помогает пережить нехватку пищи и разрешать споры.',
  'Сохраняет открытия после смены поколений.',
];
export const paths = {
  arms: [
    'Разум восьмирукого вида',
    'Каждая рука исследует свою щель. Две руки находят разные части одной раковины.',
    'Сопоставить находки на ощупь',
    'Поддеть створку обломком раковины',
    'Повторить узор на коже',
    0,
  ],
  swarm: [
    'Разум роя',
    'Разведчики оставили разные пахучие следы. Только один ведёт к пище.',
    'Сравнить следы нескольких разведчиков',
    'Проложить мостик из волокон',
    'Смешать два знакомых запаха',
    2,
  ],
  sky: [
    'Разум стаи',
    'С высоты видны две стаи. Одна кружит над пищей, другая набирает высоту в потоке.',
    'Сравнить полёт обеих стай',
    'Подхватить добычу петлёй из волокон',
    'Повторить ритм криков',
    1,
  ],
  water: [
    'Разум глубин',
    'Эхо от полости меняется. За тонкой стенкой может скрываться добыча.',
    'Послать сигналы с разных сторон',
    'Направить струю воды в щель',
    'Повторить серию щелчков',
    1,
  ],
  land: [
    'Разум следопытов',
    'На тропе появились незнакомые следы. К вечеру они исчезают у воды.',
    'Сравнить следы на обоих берегах',
    'Расколоть скорлупу камнем',
    'Сложить знак из веток',
    3,
  ],
  network: [
    'Распределённый разум',
    'Разные части колонии чувствуют изменения среды с задержкой. Вместе они могут определить направление потока.',
    'Сопоставить импульсы всей сети',
    'Сплести ловушку из волокон',
    'Передать узор импульсов',
    3,
  ],
} as const;
export type MindPath = keyof typeof paths;
export function mindPath(w: World, b: readonly number[]): MindPath {
  const shape = bodyForm(w, b);
  const movement = specialization(w, b);
  if (shape.toLowerCase().includes('восьмирукий')) return 'arms';
  if (movement === 'Шестиног' || movement === 'Панцирник') return 'swarm';
  if (shape === 'Сеть отростков' || shape === 'Колония пузырьков' || shape === 'Ветвистый полип')
    return 'network';
  const environment = creatureHabitat(w, b);
  if (environment === 'air') return 'sky';
  if (environment === 'water') return 'water';
  return 'land';
}

type Scores = [number, number, number, number];
type Option = [string, Scores, number?, number?];
export type Lesson = {
  event?: MindEvent;
  outcomes?: [string, string, string];
  scarcity?: boolean;
  cooperation?: boolean;
  title: string;
  story: string;
  question: string;
  options: Option[];
};
// Existing saves without this flag finish their original ten lessons.
export type Mind = { contact?: Contact; expanded?: boolean; isolated?: boolean; scores: number[]; singers: number; weavers: number; path: MindPath; choices: number[] };
export function awaken(stats: Population, path: MindPath): Mind {
  const scores = [
    22 + Math.round(stats.intellect / 8),
    27,
    24 + Math.round(stats.vitality / 12),
    21 + Math.round(stats.ecosystem / 12),
  ];
  scores[paths[path][5]] += 7;
  return { expanded: true, scores, singers: 0, weavers: 0, choices: [], path };
}

export function curriculum(path: MindPath, kind: World['kind'], isolated = false, expanded = true, events?: MindEvents): Lesson[] {
  const [, discovery, explore, tool, signal] = paths[path];
  const passage = {
    giant: 'между грозовыми вихрями',
    icy: 'под ледяным сводом',
    rocky: 'вдоль берега',
  }[kind];
  const medium = {
    arms: 'Старшие показывают сменой окраски, как раскрывать раковины. Молодые повторяют узоры, но не всегда понимают, к какому движению они относятся.',
    swarm:
      'Рабочие метят пути к корму. Со временем следы исчезают, а новые разведчики не знают старых дорог.',
    sky: 'Ведущие стаи знают безопасные воздушные пути. Молодым предстоит впервые пройти их без взрослых.',
    water: 'Старшие узнают по эху безопасные проходы. Детёныши пока путают тупики с поворотами.',
    land: 'Старшие умеют выбирать камни для раскалывания скорлупы. Молодые берут первые попавшиеся, и камни крошатся.',
    network:
      'После деления колонии дочерние сети теряют часть знакомых импульсов. Им приходится заново искать пищу.',
  }[path];
  const refuge =
    kind === 'giant'
      ? 'в спокойном потоке'
      : kind === 'icy'
        ? 'у тёплого подлёдного источника'
        : 'у защищённой бухты';
  const storm =
    kind === 'giant'
      ? 'Вихри унесли пищу в глубину.'
      : kind === 'icy'
        ? 'Лёд перекрыл путь к пище.'
        : 'Буря уничтожила запасы пищи.';
  const steps: Lesson[] = [
    {
      title: 'Любопытство',
      story: discovery,
      question: 'Как проверить догадку?',
      options: [
        [explore, [13, 0, -3, 4]],
        ['Наблюдать вместе с молодыми', [4, 5, 4, 6]],
        ['Отправить всех на поиски без отдыха', [16, 0, -15, 0]],
      ],
    },
    {
      title: 'Память',
      story:
        'Пища появляется в одном месте через равные промежутки времени. Старшие узнают нужный момент, а молодые часто опаздывают.',
      question: 'Как запомнить ритм?',
      options: [
        ['Довериться памяти одного знатока', [9, -4, 0, -10]],
        ['Сверять наблюдения всей группы', [5, 6, 3, 7]],
        ['Повторять сигнал перед кормлением', [0, 10, 3, 5]],
      ],
    },
    {
      title: 'Орудия',
      story:
        'Одна особь добыла пищу с помощью орудия. Остальные видели добычу, но не поняли, как её достали.',
      question: 'Как группа воспользуется открытием?',
      options: [
        [tool, [12, 0, -2, 7]],
        ['Показать приём по частям', [3, 6, 3, 9]],
        ['Отбирать добычу у умельцев', [0, -5, -16, -7]],
      ],
    },
    {
      title: 'Первая встреча с певцами',
      story:
        `Каждый сезон ${passage} кочует соседний вид. На каждом повороте старшие выводят новый мотив, а молодые повторяют его. Так соседи получили имя — певцы.`,
      question: 'Как ответить певцам?',
      options: [
        [signal, [3, 10, 2, 2], 5],
        ['Чередовать свои сигналы с песнями', [1, 12, 4, 2], 10],
        ['Отпугнуть их ложной тревогой', [7, -10, 5, 0], -12],
      ],
    },
    {
      scarcity: true,
      title: 'Первая встреча с ткачами',
      story:
        storm +
        ' Уцелевшую сеть держат знакомые по плетёным ловушкам соседи. Твой вид впервые встречается с ткачами лицом к лицу. Чтобы сеть выдержала, её нужно держать с двух сторон.',
      question: 'Как разделить работу?',
      options: [
        ['Держать сеть вместе с ткачами', [0, 4, 12, 3], 0, 10],
        ['Сделать свою сеть по образцу', [9, 0, 2, 7]],
        ['Забрать чужой улов', [0, -6, -12, 0], 0, -12],
      ],
    },
    {
      title: 'Самосознание',
      story:
        'Молодая особь замечает, что её движения меняют общий сигнал. Когда она замирает, часть узора исчезает.',
      question: 'Как понять, какая часть узора зависит от неё?',
      options: [
        ['Повторить движение и сравнить отклик', [11, 3, 0, 4]],
        ['Поменяться ролями', [6, 5, 6, 2]],
        ['Заглушить остальных', [8, -12, -8, 0]],
      ],
    },
    {
      title: 'Язык',
      story:
        'В песнях певцов у каждого места свой мотив. Вчера разведчики нашли опасный участок пути. Сегодня туда собираются молодые.',
      question: 'Как предупредить молодых об опасности?',
      options: [
        ['Соединить знаки места и времени', [6, 10, 0, 5], 4],
        ['Сочинить с певцами рассказ о пути', [1, 8, 4, 6], 8],
        ['Ограничиться криком тревоги', [0, -10, 5, -4], -6],
      ],
    },
    {
      title: 'Культура',
      story: 'Ткачи записывают открытия узорами. ' + medium,
      question: 'Что останется потомкам?',
      options: [
        ['Хранить секреты в одной семье', [8, -5, -6, -12], 0, -7],
        ['Создать общий архив с ткачами', [1, 5, 3, 13], 0, 9],
        ['Учить молодых и проверять их навыки', [6, 2, 6, 9]],
      ],
    },
    {
      title: 'Общество',
      story:
        'Несколько групп претендуют на одно убежище. В старой песне певцов здесь остановка на пути домой. Ткачи предлагают делить убежище по сезонам.',
      question: 'Кто установит правила?',
      options: [
        ['Совет всех групп', [0, 6, 10, 2], 4, 4],
        ['Хранители песен', [3, 7, 4, 3], 8, -6],
        ['Мастера ткачей', [5, 2, 4, 6], -6, 8],
      ],
    },
    {
      title: 'Поселение',
      story:
        'Группы снова встретились ' +
        refuge +
        '. Здесь хватит ресурсов для постоянного поселения, если вместе заботиться о запасах и обучении.',
      question: 'С чего начать поселение?',
      options: [
        ['Открыть школу для всех семей', [5, 5, 5, 7]],
        ['Устроить мастерские изобретателей', [12, 1, 1, 8]],
        ['Создать общий запас и совет', [1, 8, 12, 1]],
      ],
    },
  ];


  // Keep the learning curve while removing diplomacy on solitary worlds.
  const local: Record<number, [string, string, string, string[]]> = {
    3: ['Первый диалог', 'Разведчики зовут группу к пище, но издалека их зов похож на сигнал тревоги.',
      'Как различить сигналы?', [signal, 'Ввести ответный сигнал', 'Кричать громче остальных']],
    4: ['Взаимопомощь', storm + ' У одной семьи остались припасы, другая знает путь к пище.',
      'Как пережить голод?', ['Поделиться запасами и идти вместе', 'Отправить разведчиков', 'Забрать чужие припасы']],
    6: ['Язык', 'Молодые собираются на опасный участок пути. Простым криком нельзя объяснить, где им грозит беда.',
      'Как предупредить молодых?', ['Соединить знаки места и времени', 'Показать путь с помощью меток', 'Ограничиться криком тревоги']],
    7: ['Культура', medium, 'Как сохранить открытия?', ['Хранить секреты в семье', 'Создать общий архив', 'Обучать молодых на практике']],
    8: ['Общество', 'Несколько семей нашли одно убежище. Каждая считает его своим.',
      'Кто установит правила?', ['Совет всех семей', 'Старейшины', 'Мастера']],
  };
  const core = isolated ? steps.map((step, i) => {
    if (!local[i]) return step;
    const [title, story, question, labels] = local[i];
    return { ...step, title, story, question, options: step.options.map((o, j): Option => [labels[j], o[1]]) };
  }) : steps;
  if (!expanded) return core;
  const route = expandLessons(core, refuge, isolated);
  if (events) applyMindEvents(route, kind, events);
  return route;
}

const outcomes = ['adaptation','language','split','memory'] as const;
export type MindEnding = typeof outcomes[number] | 'scarcity' | 'exhaustion';
const losses = [
  'Группа перестала проверять новые способы добычи пищи. После перемены условий привычные приёмы больше не помогли.',
  'Изолированные группы утратили общий язык. Открытия остались в пределах отдельных семей.',
  'Споры за пищу раскололи группу. Семьи разошлись и не смогли основать общее поселение.',
  'Последние хранители навыков погибли, не успев обучить преемников. Потомки утратили их открытия.',
];
export function learn(m: Mind, lesson: Lesson, choice: number, last: boolean) {
  const wait: Option = ['Не вмешиваться', [-3, -3, -4, -4]];
  const [label, change, singers = 0, weavers = 0] = choice === 3 ? wait : lesson.options[choice];
  let delta = change;
  let support = '';
  if (lesson.cooperation && !m.isolated && choice === 0) {
    const help = (attitude: number) => attitude >= 8 ? 5 : attitude < 0 ? -4 : 0;
    delta = [...delta];
    delta[1] += help(m.singers);
    delta[3] += help(m.weavers);
    support = [m.singers >= 8 ? 'Певцы показали безопасный путь.' : m.singers < 0 ? 'Певцы скрыли свои маршруты.' : '',
      m.weavers >= 8 ? 'Ткачи научили укреплять укрытия.' : m.weavers < 0 ? 'Ткачи отказались делиться опытом.' : ''].filter(Boolean).join(' ');
  }
  const scores = m.scores.map((n, i) => Math.min(100, Math.max(0, n + delta[i])));
  const next: Mind = {
    ...m,
    scores,
    singers: m.singers + singers,
    weavers: m.weavers + weavers,
    choices: [...m.choices, choice],
  };
  if (lesson.event === 'visitors') {
    next.contact = (['exchange', 'observe', 'silence', 'missed'] as const)[choice];
  }
  const costly = scores[0] >= 55 && scores[2] < 15 && scores[2] > 0;
  const hungry = !!lesson.scarcity && scores[2] < 20;
  const risks = scores.flatMap((n, i) =>
    n === 0 || (last && n < target) || (i === 2 && (costly || hungry)) || (i === 0 && costly) ? [i] : [],
  );
  const warning = costly
    ? 'На обучение не хватит пищи'
    : hungry
      ? 'Группе не хватит сплочённости для совместной добычи'
      : undefined;
  const failure = costly
    ? 'Обучение требовало всё больше энергии. Без взаимопомощи группе не хватило пищи для выживания.'
    : hungry
      ? 'После перемены условий разрозненные группы не смогли добыть достаточно пищи. Популяция вымерла.'
      : risks.length
        ? losses[risks[0]]
        : undefined;
  const ending: MindEnding | undefined = costly ? 'exhaustion' : hungry ? 'scarcity' : outcomes[risks[0]];
  return {
    ending,
    next,
    label,
    warning,
    failure,
    risks,
    extinct: costly || hungry || scores[0] === 0,
    support,
    outcome: lesson.outcomes?.[choice] ?? (lesson.event === 'visitors' ? 'Гости не дождались ответа и покинули орбиту.' : undefined),
    duration: m.expanded ? (choice === 3 ? 0.052 : 0.04) : (choice === 3 ? 0.13 : 0.1),
  };
}
export function relations(m: Mind) {
  if (m.isolated) return 'На планете только твой вид научился сохранять открытия поколений.';
  const contact = m.expanded ? firstContact : 3;
  if (m.choices.length <= contact) return 'Другие виды пока держатся в стороне.';
  const attitude = (n: number) => (n >= 8 ? 'союзники' : n < 0 ? 'соперники' : 'нейтральны');
  return 'Певцы — ' + attitude(m.singers) + (m.choices.length <= contact + 1 ? '.' : '. Ткачи — ' + attitude(m.weavers) + '.');
}
