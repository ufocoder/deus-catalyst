export const divisionTurn = 1;
export const competitionTurn = 5;
export const partnerTurn = 8;
export const attackTurn = 12;
export const impulseTurn = 18;
export const cavityTurn = 20;
export const heartbeatTurn = 22;

// The colony forms only after the player resolves the first group decision.
export function cellStage(turn: number) {
  if (turn < competitionTurn) return 0;
  if (turn <= 10) return 1;
  if (turn < 16) return 2;
  if (turn < 20) return 3;
  return 4;
}

export function cellProfile(
  chemistry: readonly number[],
  evolution?: { choices: readonly number[]; traits: readonly string[]; legacy?: boolean },
) {
  const [, shell, cargo, exchange, division, , , memory, energy, mutation] = chemistry.slice(14);
  const membrane = ['Липидная мембрана', 'Кристаллическая оболочка', 'Без оболочки'][shell];
  const genome = memory === 0 ? 'ДНК' : memory === 1 || cargo === 0 ? 'РНК' : undefined;

  // Older saves start biology with the colony decision, skipping the single-cell route.
  const cells = evolution && !evolution.legacy ? evolution.choices : [];
  const traits = evolution?.traits ?? [];
  const stages = ['Одиночная клетка', 'Группа клеток', 'Колония', 'Специализация клеток', 'Ткани'];
  const organization = !evolution ? 'Протоклетка' : evolution.legacy
    ? (evolution.choices.length ? 'Колония' : 'Группа клеток')
    : stages[cellStage(cells.length)];
  const resistance = [
    traits.includes('ТЕРМОФИЛ') && 'жаре',
    traits.includes('КРИОФИЛ') && 'холоду',
    traits.includes('УСТОЙЧИВОСТЬ К ИЗЛУЧЕНИЮ') && 'излучению',
  ].filter(Boolean).join(' и ');

  const attributes: [string, string][] = [];
  function add(label: string, value?: string) {
    if (value) attributes.push([label, value]);
  }
  add('Организация', organization);
  add('Проницаемость', ['Низкая', 'Регулируемая', 'Высокая'][cells[2]] ??
    ['Высокая', 'Поры закрыты', 'Избирательная'][exchange]);
  add('Источник энергии', ['Поток ионов', 'Органика'][energy]);
  add('Частота мутаций', traits.includes('ГИПЕРМУТАТОР') ? 'Высокая' :
    ['Умеренная', 'Низкая', 'Высокая'][mutation]);
  const rhythm = ['Быстрый', 'После накопления запасов', 'Зависит от пищи'][cells[1]];
  if (rhythm) add('Ритм деления', rhythm);
  else add('Деление', ['Надвое', 'Редкое', 'Под действием течения'][division]);
  add('Движение', ['Волна сокращений', 'За ведущими клетками', 'Дрейф'][cells[14]] ??
    ['По следу пищи', 'Без движения', 'Поиск новых мест'][cells[3]] ??
    (cells[0] === 1 ? 'За потоком пищи' : undefined));
  add('Симбиоз', ['Постоянный', 'Временный', 'Нет'][cells[partnerTurn]]);
  if (resistance) add('Устойчивость', 'К ' + resistance);
  if (traits.includes('ЛИПИДНЫЙ МАГНАТ') || cells[6] === 2) add('Защита', 'Прочная оболочка');

  const caption = [membrane ?? 'Оболочка формируется'];
  if (genome) caption.push(genome);
  return { caption, attributes };
}

export type CellProfile = ReturnType<typeof cellProfile>;
