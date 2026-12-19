import { movementChoice } from '../game/locomotion.ts';
import { gaitOptions, canSpecialize, movementOptions, type Specialization } from '../morphology.ts';
import type { World } from '../world.ts';
import type { Choice, Step } from '../game/types.ts';

const adaptations: Record<Specialization, Choice> = {
  Парусник: {
    label: 'Поднять парус над спиной',
    effect: { mutability: 7, ecosystem: -4 },
    note: 'Парусники меняют наклон гребня и перелетают с берега на берег.',
  },
  Светолов: {
    label: 'Заманивать добычу светящимися усиками',
    effect: { vitality: 8, ecosystem: -5 },
    note: 'Подо льдом мелкие обитатели плывут к мерцающим усикам светолова.',
  },
  Аэростат: {
    label: 'Вырастить воздушные мешки',
    effect: { vitality: 6, mutability: -3 },
    note: 'Воздушные мешки удерживают аэростата в облаках даже при слабом ветре.',
  },
  Прямоход: {
    label: 'Встать на две ноги и освободить руки',
    effect: { intellect: 8, mutability: -5 },
    note: 'Прямоходы научились переносить пищу в руках, но теперь им труднее лазать по скалам.',
  },
  Планер: {
    label: 'Планировать на широких перепонках',
    effect: { vitality: 7, mutability: -4 },
    note: 'Планеры экономят силы, но зависят от восходящих потоков.',
  },
  Махокрыл: {
    label: 'Развить мощные мышцы крыльев',
    effect: { vitality: -6, mutability: 9 },
    note: 'Махокрылы сами набирают высоту, расходуя больше энергии.',
  },
  Шестиног: {
    label: 'Развить три пары цепких ног',
    effect: { vitality: 7, mutability: -5 },
    note: 'Шестиноги удерживаются на неровностях даже в сильном потоке.',
  },
  Панцирник: {
    label: 'Укрепить сегменты наружного панциря',
    effect: { vitality: 10, mutability: -7 },
    note: 'Панцирники выдерживают удары, но тяжёлые пластины мешают двигаться.',
  },
  Четырёхкрыл: {
    label: 'Развить шесть ног и две пары крыльев',
    effect: { intellect: 8, vitality: -6 },
    note: 'Четырёхкрылы учатся согласовывать взмахи и зависать над кормом.',
  },
  Ластокрыл: {
    label: 'Превратить боковые выросты в ласты',
    effect: { mutability: 9, vitality: -4 },
    note: 'Ластокрылы маневрируют под ледяным сводом.',
  },
};

export function movementStep(step: Step, home: World, path: readonly number[]): Step {
  if (step.stage === 1 && step.phase === 3) {
    const extra = path[2] === 0
      ? { label: 'Вырастить венец из пластин', effect: { vitality: 6, mutability: -4 },
          note: 'Пластины сомкнулись вокруг центра колонии и защитили её от ударов.' }
      : { label: 'Сплести гибкие нити в косу', effect: { mutability: 7, vitality: -4 },
          note: 'Нити сплелись в гибкое тело, которое протискивается в узкие щели.' };
    return { ...step, choices: [...step.choices, extra] };
  }
  if (step.stage !== 6) return step;
  if (step.phase === 0) return withNewNiche(step, home, path);
  const modes = gaitOptions(home, path);
  if (step.phase === 1 && modes.length) {
    const terrain = home.kind === 'icy' ? 'Подо льдом течение срывает потомков с опоры.'
      : home.kind === 'giant' ? 'Потоки то сближают, то разбрасывают плавучие колонии.'
      : home.gravity >= 10 ? 'Сильное притяжение прижимает тело к камням.'
      : 'Между кормовыми участками лежат гребни скал и глубокие щели.';
    return { ...step, view: 'creature', title: 'Способ передвижения',
      text: terrain + ' Как потомки доберутся до пищи?',
      choices: modes.map(id => movementChoice(id, home)) };
  }
  if (!canSpecialize(home, path)) return step;
  const ice = home.kind === 'icy';
  const options = movementOptions(home, path);
  if (step.phase !== 1 || !options.length) return step;
  const story =
    options.includes('Прямоход')
      ? 'На берегу одни потомки цепляются за камни, другие встают на задние ноги и подбирают пищу передними конечностями.'
      : options[0] === 'Шестиног'
      ? 'У потомков появились сочленённые ноги и плотные покровы. Одни лучше цепляются за опору, другие легче перемещаются между убежищами.'
      : ice
        ? 'Широкие выросты помогают плыть, а цепкие конечности позволяют держаться за лёд.'
        : home.gravity >= 10
          ? 'При сильном притяжении активный полёт требует много энергии. Широкие крылья помогают использовать восходящие потоки.'
          : 'Потомки с широкими перепонками подолгу парят. Другие научились менять направление взмахами крыльев.';
  const choices = options.map((form) => adaptations[form]);
  return {
    ...step,
    title: 'Способ передвижения',
    text: story + ' Какую особенность унаследуют потомки?',
    choices,
  };
}

function withNewNiche(step: Step, home: World, path: readonly number[]): Step {
  const ice = home.kind === 'icy', gas = home.kind === 'giant';
  if (canSpecialize(home, path)) {
    const habitat = ice
      ? 'Течения выносят потомков к нижней стороне льда.'
      : gas
        ? 'В облаках дрейфуют колонии, на которых можно жить и кормиться.'
        : 'За многие поколения часть потомков освоила влажные берега. Лёгкие особи с боковыми выростами всё дольше удерживаются в воздухе после прыжка.';
    const labels = [
      gas ? 'Освоить разные ярусы облаков' : 'Приспособиться к разным глубинам',
      ice ? 'Освоить толщу воды подо льдом' : 'Освоить воздушные потоки',
      gas
        ? 'Жить на дрейфующих колониях'
        : ice
          ? 'Закрепиться в трещинах льда'
          : 'Освоить расщелины на берегу',
    ];
    step = {
      ...step,
      view: 'creature',
      title: 'Новые среды',
      text: habitat + ' На рост цепких конечностей для жизни на опоре уйдёт часть запасов. Где поселятся потомки?',
      choices: step.choices.map((choice, i) => ({
        ...choice,
        label: labels[i],
        note: [
          gas ? 'В каждом ярусе облаков выжили те, кому подошла его температура.' : 'На каждой глубине выжили те, кто приспособился к местным условиям.',
          'Боковые выросты стали шире и подвижнее.',
          'Потомки освоили новые опоры. На рост цепких конечностей ушла часть запасов.',
        ][i],
      })),
    };
  }
  const label = ice ? 'Исследовать подлёдные скалы' : gas ? 'Перемещаться между парящими колониями' : 'Освоить скалистый берег';
  return { ...step, view: home.kind === 'rocky' ? 'creature' : step.view, choices: [...step.choices, {
    label, effect: { mutability: 6, vitality: -4 },
    note: gas ? 'Потомки ищут пищу между парящими колониями.' : 'Потомки ищут опору на скалах.',
  }] };
}
