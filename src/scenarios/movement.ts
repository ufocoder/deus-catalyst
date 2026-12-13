import { canSpecialize, movementOptions, type Specialization } from '../morphology.ts';
import type { World } from '../world.ts';
import type { Choice, Step } from '../game/types.ts';

const adaptations: Record<Specialization, Choice> = {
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
  if (step.stage !== 6 || !canSpecialize(home, path)) return step;
  const ice = home.kind === 'icy',
    gas = home.kind === 'giant';
  if (step.phase === 0) {
    const habitat = ice
      ? 'Течения выносят потомков к нижней стороне льда.'
      : gas
        ? 'В облаках дрейфуют колонии, на которых можно жить и кормиться.'
        : 'За многие поколения часть потомков освоила влажные берега. Лёгкие особи с боковыми выростами всё дольше удерживаются в воздухе после прыжка.';
    const labels = [
      'Сохранить прежний образ жизни',
      ice ? 'Освоить толщу воды подо льдом' : 'Освоить воздушные потоки',
      gas
        ? 'Жить на дрейфующих колониях'
        : ice
          ? 'Закрепиться в трещинах льда'
          : 'Освоить расщелины на берегу',
    ];
    return {
      ...step,
      view: 'creature',
      title: 'Новые среды',
      text: habitat + ' Где закрепятся потомки?',
      choices: step.choices.map((choice, i) => ({
        ...choice,
        label: labels[i],
        note: [
          'Потомки сохранили прежнее строение тела.',
          'Боковые выросты стали шире и подвижнее.',
          'У потомков развились цепкие конечности.',
        ][i],
      })),
    };
  }
  const options = movementOptions(home, path);
  if (step.phase !== 1 || !options.length) return step;
  const story =
    options[0] === 'Шестиног'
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
