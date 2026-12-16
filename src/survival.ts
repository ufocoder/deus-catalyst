import { loss, populationScene } from './game/aftermath.ts';
import { orbitalClimate, waterLoss } from './game/orbitalClimate.ts';
import { atmosphere, type System } from './world.ts';
import type { Chemistry, Population, Era, Step } from './game/types.ts';

// Decision indices refer to the displayed alternatives. -1 means no intervention.
function neglected(path: number[]) {
  return path.length >= 3 && path.slice(-3).every((i) => i === -1);
}

export function chemistryFailure(d: number[], s: Chemistry, world: System) {
  return chemistryOutcome(d, s, world)?.reason;
}

function below<K extends keyof (Chemistry & Population)>(stats: Record<NoInfer<K>, number>, limits: Record<K, number>) {
  return (Object.keys(limits) as K[]).filter(key => stats[key] < limits[key]);
}

export const metabolismGoal = { energy: 28, concentration: 30 } as const;
export const inheritanceGoal = { complexity: 55, stability: 32 } as const;

export function chemistryOutcome(d: number[], s: Chemistry, world: System) {
  const { energy, concentration, complexity, stability } = s;
  const last = d.length - 1;
  const choice = d[last];
  if (neglected(d))
    return loss('dilute', 'За время ожидания условия изменились. Продукты реакций рассеялись быстрее, чем успели накопиться.');
  if (energy >= 90 && stability < 48)
    return loss('heat', 'При таком нагреве неустойчивые соединения распадались быстрее, чем образовывались новые.', 'energy', 'stability');
  if (last >= 5 && concentration < 18)
    return loss('dilute', 'Вода разбавила раствор. Молекулы слишком редко встречались, и новые цепочки перестали расти.', 'concentration');
  if (last >= 10 && (energy < 16 || stability < 15))
    return energy < 16
      ? loss('energy', 'Энергии перестало хватать на сборку новых молекул.', 'energy')
      : loss('fragments', 'Связи распадались быстрее, чем цепочки успевали удлиниться.', 'stability');
  if (last === 2) {
    const reason = waterLoss(world, d);
    if (reason) {
      const frozen = world.kind === 'giant' ? 'frost' : 'ice';
      return loss(orbitalClimate(world, d).risk === 'heat' ? 'drought' : frozen, reason);
    }
  }
  if (world.kind !== 'rocky' && last < 10) {
    const gas = world.kind === 'giant';
    if (last === 1 && choice === 2 && d[0] !== 0)
      return gas
        ? loss('vapor', 'Капли опустились в горячие слои и испарились. Восходящего потока не хватило.')
        : loss('ice', 'Тонкая кора быстро потеряла тепло. Последние карманы жидкой воды замёрзли.');
    if (last === 2 && choice !== 1 && energy < 34)
      return gas
        ? loss('frost', 'За пределами тёплого слоя капли замёрзли.', 'energy')
        : loss('ice', 'Без притока тепла вода в трещинах замёрзла.', 'energy');
    if (last === 3 && choice === 0 && stability < 42)
      return loss('impact', 'Удар разрушил последние очаги химических реакций.', 'stability');
    if (last === 7 && choice === 2 && (d[2] === 2 || d[6] === 1))
      return loss(gas ? 'vapor' : 'ice', 'Вся жидкая вода в этой среде исчезла. Рост цепочек прервался.');
    if (last === 9 && concentration < 34)
      return loss('dilute', 'Молекулы остались слишком далеко друг от друга. Цепочки не сформировались.', 'concentration');
    return;
  }
  switch (last) {
    case 1:
      if (choice === 1 && world.volcanism === 2 && world.sunlight === 2 && atmosphere(world, d).pressure >= 4)
        return loss('greenhouse', 'При ярком свете звезды новые выбросы углекислого газа задержали слишком много тепла. Пар так и не сконденсировался в океаны.');
      if (world.gravity < 6 && choice === 2 && d[0] !== 1)
        return loss('escape', 'Из-за слабого притяжения планета потеряла слишком много газов при ударах. Водяной пар рассеялся, и океаны не образовались.');
      if (d[0] === 2 && choice === 2)
        return loss('escape', 'Повторные удары унесли большую часть паровой атмосферы. В этой истории воды для устойчивых водоёмов не осталось.');
      break;
    case 2:
      if (world.water === 0 && world.sunlight === 2 && choice === 2)
        return loss('drought', 'Под ярким светом звезды последние озёра испарились. Запаса воды не хватило, чтобы наполнить их снова.');
      if (d[0] === 2 && d[1] === 1 && choice !== 1)
        return loss('greenhouse', 'После ударов и новых извержений неглубокие водоёмы выкипели. Глубокие бассейны дольше удерживали бы воду.');
      break;
    case 3:
      if (choice === 0 && stability < 42)
        return loss('impact', 'Удар испарил воду в последних пригодных для реакций бассейнах.', 'stability');
      break;
    case 4:
      if (choice === 1 && world.flares === 2 && atmosphere(world, d).pressure < 1 && d[2] !== 1)
        return loss('radiation', 'Серия вспышек разрушила органику на мелководье. Разреженная атмосфера не смогла ослабить излучение.');
      if (choice === 1 && d[1] === 2 && d[2] !== 1)
        return loss('radiation', 'Без защиты атмосферы и толщи воды ультрафиолет разрушил органику у поверхности.');
      break;
    case 7:
      if (choice === 2 && (d[2] === 2 || d[6] === 1))
        return loss('drought', 'Изолированные лужи пересохли. Следующий прилив до них не дошёл.');
      break;
    case 9:
      if (concentration < 34)
        return loss('dilute', 'Раствор остался слишком разбавленным для следующей стадии. Попробуй сконцентрировать органику на мелководье.', 'concentration');
      break;
    case 12: {
      if (choice !== 2) break;
      const heat: (keyof Chemistry)[] = [];
      if (energy > 70) heat.push('energy');
      if (stability < 45) heat.push('stability');
      if (heat.length)
        return loss('heat', `Нагрев разрушил цепочки. Энергия после хода — ${energy} (допустимо до 70), устойчивость — ${stability} (нужно хотя бы 45).`, ...heat);
      break;
    }
    case 14:
      if (complexity < 50 || (choice === 1 && d[13] !== 0))
        return loss('fragments', 'Сохранились только короткие фрагменты. Они не смогли удержать наследственную информацию.', ...below(s, { complexity: 50 }));
      break;
    case 16:
      if (d[15] === 2 || d[15] === -1)
        return loss('dilute', 'Без оболочки или минеральных пор молекулы рассеялись. Реакции не удалось удержать в одном месте.');
      if (choice !== 0)
        return choice === 2
          ? loss('empty', 'Пептиды ускоряли реакции, но у этой линии не оказалось цепочки, которую потомки могли бы копировать.')
          : loss('empty', 'В пузырьках не оказалось наследственного материала. Даже при делении им нечего было передать потомкам.');
      if (d[13] === 1 && d[14] !== 0)
        return loss('fragments', 'В растворе остались пептиды, но не уцелело ни одной целой цепочки РНК для захвата.');
      break;
    case 17:
      if (choice === 1 || choice === -1)
        return loss('starvation', 'Питательные вещества внутри закончились. Без обмена со средой протоклетка перестала расти.');
      if (choice === 0 && stability < 50)
        return loss('leak', 'Слишком проницаемая оболочка не удержала содержимое. Цепочки ушли в раствор.', 'stability');
      break;
    case 18:
      if (choice === 2 && (complexity < 70 || stability < 55))
        return loss('division', 'После случайного деления ни один пузырёк не получил полный набор молекул.', ...below(s, { complexity: 70, stability: 55 }));
      break;
    case 19:
      if (d[18] === -1 || (d[18] === 1 && choice !== 0))
        return loss('rupture', 'Медленно растущие пузырьки разрушились раньше, чем появилась устойчивая линия потомков.');
      if (choice === -1 && d[18] === 2)
        return loss('empty', 'Среди случайных копий преобладали пустые оболочки. Последняя линия с РНК исчезла.');
      break;
    case 20:
      if (choice === 2 && energy < 45) return loss('energy', 'Запас энергии иссяк при попытке ускорить все реакции сразу.', 'energy');
      break;
    case 21:
      if (choice === 0 && (complexity < 65 || d[20] === -1))
        return loss('mutation', 'Для перехода к ДНК не хватило работающих катализаторов. Старый способ копирования уже был утрачен.', ...below(s, { complexity: 65 }));
      break;
    case 22:
      if (choice === 0 && d[17] === 0)
        return loss('leak', 'Через открытые поры ионы свободно проходили в обе стороны. Перепад исчез, и клетка осталась без энергии.');
      if (choice === 1 && concentration < 48)
        return loss('starvation', 'Готовой органики в воде не хватило, чтобы прокормить следующее поколение.', 'concentration');
      if (choice === 2 && energy < 34)
        return loss('energy', 'Прежний обмен больше не покрывал затраты на копирование и рост.', 'energy');
      break;
    case 23:
      if (choice === 2 && (d[21] === 1 || stability < 48))
        return loss('mutation', 'Ошибки копирования накапливались. Потомки утратили работающие последовательности.', ...below(s, { stability: 48 }));
      break;
    case 24:
      if (d[22] === -1 || energy < metabolismGoal.energy || concentration < metabolismGoal.concentration)
        return loss('starvation', 'У протоклеток не сложился устойчивый обмен. Последнее поколение исчерпало доступное питание.', ...below(s, metabolismGoal));
      if (d[21] === -1 || complexity < inheritanceGoal.complexity || stability < inheritanceGoal.stability)
        return loss('mutation', 'Копии слишком часто теряли наследственную информацию. Линия оборвалась.', ...below(s, inheritanceGoal));
      if (choice === 1 && d[23] === 1)
        return loss('uniform', 'При почти неизменном копировании не возникло вариантов, способных пережить смену среды.');
      if (choice === 2 && (energy < 60 || concentration < 55))
        return loss('starvation', 'Быстрый обмен истощил запасы до следующего деления.', ...below(s, { energy: 60, concentration: 55 }));
      if (choice === -1 && (energy < 50 || stability < 60))
        return loss('rupture', 'Без вмешательства хрупкие протоклетки не пережили очередную смену условий.', ...below(s, { energy: 50, stability: 60 }));
  }
}

export const learningTarget = 65;
const survivalMinimum = { vitality: 12, ecosystem: 14, mutability: 1 };
const feedingMinimum = 35;
const refugeMinimum = { mutability: 30, ecosystem: 30, vitality: 28 };
const climateMinimum = 36;
export const organismGoal = { vitality: survivalMinimum.vitality, ecosystem: feedingMinimum, mutability: climateMinimum };

// Only unconditional checkpoints count. A particular choice may need more.
export function biologyTargets(steps: readonly Step[], index: number): Population {
  const upcoming = steps.slice(index);
  const ahead = (stage: number, phase: number) =>
    upcoming.some(step => step.stage === stage && step.phase === phase);
  const refuge = ahead(5, 4);
  return {
    intellect: learningTarget,
    vitality: refuge ? refugeMinimum.vitality : survivalMinimum.vitality,
    ecosystem: ahead(2, 4) ? feedingMinimum : refuge ? refugeMinimum.ecosystem : survivalMinimum.ecosystem,
    mutability: refuge ? refugeMinimum.mutability : ahead(8, 0) ? climateMinimum : survivalMinimum.mutability,
  };
}

export function biologyFailure(
  d: number[],
  s: Population,
  stage?: number,
  phase?: number,
  event?: Era,
  kind: System['kind'] = 'rocky',
  traits = d,
  chapter?: Step['chapter'],
) {
  const choice = d[d.length - 1];
  const scene = () => populationScene({ stage, phase, era: event }, 'extinction');
  if (neglected(d))
    return loss(scene(), 'Среда менялась несколько поколений подряд. Популяция не успела приспособиться и исчезла.');
  if (event && choice === -1) return loss(scene(), 'Угроза настигла популяцию до того, как она нашла укрытие.');
  if (!(stage === 1 && phase === 0) && s.ecosystem < survivalMinimum.ecosystem) {
    const reason = kind === 'giant'
      ? 'В облаках почти не осталось питательного планктона. Последние особи погибли от голода.'
      : 'Пищи становилось всё меньше. В конце концов последние особи погибли от голода.';
    return loss('famine', reason, 'ecosystem');
  }
  if (s.vitality < survivalMinimum.vitality)
    return loss(scene(), 'Потери превысили рождаемость. Выживших не хватило для восстановления популяции.', 'vitality');

  if (stage === 1 && phase === (chapter === 2 ? 2 : 4) && traits[1] === 2 && traits[2] === 0)
    return loss('starvation', 'Под жёстким панцирем внутренние клетки остались без питания. В колонии не было клеток, которые доставляли бы им пищу.');
  if (chapter === 2 && stage === 1 && phase === 3) {
    const missing = below(s, organismGoal);
    if (missing.length)
      return loss(scene(), 'Колония не смогла поддерживать обмен веществ во всех тканях. Для роста тела нужны запасы пищи и способность к адаптации.', ...missing);
  }
  if (stage === 2 && phase === 4 && s.ecosystem < feedingMinimum)
    return loss('famine', 'Кормовые участки истощились быстрее, чем восстанавливались.', 'ecosystem');

  if (stage === 5 && phase === 2 && choice === 1 && d[5] === 0 && s.mutability < 48)
    return kind === 'icy'
      ? loss('deep', 'Вдали от источников симбиотические микробы лишились привычных веществ. Вид не успел сменить рацион.', 'mutability')
      : loss('deep', 'В глубинах нет света. Вид зависел от фотосинтеза и не успел перейти на другое питание.', 'mutability');
  if (stage === 5 && phase === 4) {
    const missing = below(s, refugeMinimum);
    if (missing.length)
      return loss(scene(), 'После катастрофы популяция не смогла закрепиться в оставшихся убежищах.', ...missing);
  }
  if (event === 'eruption' && choice === 0 && s.ecosystem < 40)
    return loss('famine', 'Пищевая сеть уже была истощена. Запасов не хватило до возвращения пищи.', 'ecosystem');
  if (stage === 8 && phase === 0 && s.mutability < climateMinimum)
    return loss('climate', 'Смена климата опередила адаптацию. Вид лишился пригодной среды обитания.', 'mutability');
}

export function branchEnd(d: number[], s: Population, stage?: number, phase?: number) {
  const choice = d.at(-1)!;
  if (stage === 1 && phase === 0 && (choice === 2 || choice === -1))
    return 'Одиночные клетки продолжают размножаться. В этой линии не возникло многоклеточное тело.';
  if (stage === 3 && phase === 4 && (d[11] === -1 || d[13] === -1))
    return 'Органы чувств так и не связались в единую систему. Эта ветвь осталась на уровне простых реакций.';
  if (
    stage === 10 &&
    phase === 4 &&
    (s.intellect < learningTarget || d[49] < 0 || d[49] === 2 || d[51] < 0 || d[51] === 2 || choice < 0 || choice === 2)
  )
    return 'Вид выжил, но не смог накапливать знания поколениями. Для этого нужны память, символы и передача опыта другим особям.';
}
