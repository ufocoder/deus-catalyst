type NeighborKind = 'rocky' | 'giant' | 'icy';
type Orbit = { kind: NeighborKind; slot: number; birth: number; end: number; power: number; phase: number };

export type World = ReturnType<typeof generateWorld>;

export function generateWorld(random: () => number = Math.random) {
  const level = () => Math.floor(random() * 3);
  const orbit = (kind: NeighborKind, slot: number, birth = 0, end = Infinity): Orbit => ({
    kind,
    slot,
    birth,
    end,
    power: 1 + level(),
    phase: random() * Math.PI * 2,
  });
  const orbits = [orbit('rocky', 0), orbit('rocky', 1), orbit('giant', 3)];
  // The entire timeline is fixed before the player sees the first question.
  orbits.push(orbit('icy', 4));
  orbits.push(orbit('rocky', 2, random() < 0.5 ? 0 : 2 + level(), 9 + level() * 3));
  orbits.push(orbit('icy', 5, 5 + level(), 32 + Math.floor(random() * 38)));
  orbits.sort((a, b) => a.slot - b.slot);
  const candidates = orbits
    .filter((o) => !o.birth)
    .map((o) => {
      const radius = o.kind === 'giant' ? 45000 + level() * 10000 : 4000 + 100 * Math.floor(random() * 41);
      const density =
        o.kind === 'giant' ? 1200 : (o.kind === 'icy' ? 2400 : 3600) + 100 * Math.floor(random() * 27);
      const mass = (4 / 3) * Math.PI * (radius * 1000) ** 3 * density;
      return {
        slot: o.slot,
        kind: o.kind,
        radius,
        mass,
        gravity: (6.6743e-11 * mass) / (radius * 1000) ** 2,
        water: o.kind === 'icy' ? 2 : o.slot === 0 ? Math.min(1, level()) : level(),
        volcanism: o.kind === 'giant' ? 0 : level(),
        pressure: [0.6, 2, 8][level()],
        gas: o.kind === 'giant' ? 3 : level(),
        terrainSeed: random() * 1000,
      };
    });
  return {
    ...candidates[1],
    candidates,
    orbits,
    starSeed: random() * 1000,
    scattering: random() < 0.5 ? -1 : 1,
    cycle: 6 + level() * 2,
    brightening: 12 + Math.floor(random() * 28),
    stellarLight: level(),
    flares: level(),
  };
}

export function systemAt(origin: World, age: number) {
  const phase = (age * 2 * Math.PI) / origin.cycle;
  const flares = Math.max(0, Math.min(2, origin.flares + Math.round(Math.sin(phase))));
  const stellarLight = Math.min(2, origin.stellarLight + Number(age >= origin.brightening));
  // The merged body remains on the innermost orbit.
  const merged = origin.orbits.some((o) => o.slot === 2 && age >= o.end);
  const home = merged && origin.slot === 2 ? 0 : origin.slot;
  const sunlight = Math.max(
    0,
    Math.min(2, stellarLight + (home === 0 ? 1 : home >= 3 ? -2 : home === 2 ? -1 : 0)),
  );
  const neighbors = { rocky: 0, giant: 0, icy: 0 };
  const bodies = origin.orbits
    .filter((o) => o.slot !== home && age >= o.birth && age < o.end)
    .map((o) => {
      const strength = Math.min(
        3,
        Math.max(1, o.power + Math.round(Math.sin(phase * 0.5 + o.phase) - Math.sin(o.phase))),
      );
      neighbors[o.kind] = Math.min(3, neighbors[o.kind] + strength);
      return { ...o, strength };
    });
  neighbors.giant *= origin.scattering;
  const events: string[] = [];
  for (const o of origin.orbits) {
    if (age && o.birth === age)
      events.push(
        o.kind === 'rocky'
          ? 'Из обломков собралась новая каменистая планета.'
          : 'На окраине системы сформировалась ледяная планета.',
      );
    if (o.end === age)
      events.push(
        o.kind === 'rocky'
          ? 'Две каменистые планеты столкнулись и слились.'
          : 'После сближения с гигантом ледяная планета покинула систему.',
      );
  }
  if (age === origin.brightening && stellarLight > origin.stellarLight) events.push('Звезда стала ярче.');
  return { ...origin, home, stellarLight, age, flares, sunlight, neighbors, bodies, events };
}

export type System = ReturnType<typeof systemAt>;

// A simplified atmosphere for the current playthrough, derived from player decisions.
export function atmosphere(w: World, choices: readonly number[]) {
  const pressure = w.pressure * ([1.5, 2, 0.25][choices[1]] ?? 1);
  const gas = w.kind === 'giant' ? 3 : choices[1] === 1 ? 2 : w.gas;
  return { pressure, gas };
}

export function startingConditions(world: System) {
  return {
    energy: 48 + (world.sunlight - 1) * 6 + (world.volcanism - 1) * 5,
    concentration: 48 + (1 - world.water) * 8,
    stability: 55 + Math.round((world.gravity - 9) * 0.8) - (world.flares - 1) * 5,
    complexity: 38,
    vitality: 0,
    mutability: 0,
    intellect: 0,
    ecosystem: 0,
  };
}

// Signed giant strength models two scattering regimes, not a physical orbit solver.
export function systemNotes(w: System) {
  const { rocky, giant, icy } = w.neighbors;
  return {
    rocky: ['Слабые колебания нагрева', 'Заметные перепады нагрева', 'Резкие перепады нагрева'][rocky - 1],
    giant: giant < 0 ? 'Уводит часть обломков от нас' : 'Направляет обломки к нам',
    icy: ['Редкие ледяные тела', 'Умеренный поток льда', 'Частые ледяные тела'][icy - 1],
  };
}

export function orbitalEvent(w: System, chemistryStep: number, era?: string) {
  const { rocky, giant, icy } = w.neighbors;
  const notes = systemNotes(w);
  if (w.kind === 'giant' && (chemistryStep === 0 || chemistryStep === 3 || era === 'comet')) {
    if (!icy || chemistryStep === 0) return;
    return {
      title: 'Ледяной поток',
      summary: 'Облака теряют устойчивость',
      hint: 'Ледяные тела с внешних орбит несут воду и возмущают облачный слой.',
      apply: (choice: number) =>
        era === 'comet'
          ? choice === 1
            ? { vitality: -3 * icy }
            : {}
          : choice === 0
            ? { stability: -3 * icy, concentration: 3 * icy }
            : {},
    };
  }
  if (chemistryStep === 0)
    return {
      title: giant < 0 ? 'Гравитационный щит' : 'Поток обломков',
      summary: giant < 0 ? 'Меньше столкновений' : 'Выше риск столкновений',
      hint:
        'Газовый гигант ' +
        notes.giant.toLowerCase() +
        (giant < 0 ? '. Крупные столкновения менее вероятны.' : '. Риск крупных столкновений повышен.'),
      apply: (choice: number) => (choice === 2 ? { stability: -4 * giant, energy: 2 * giant } : {}),
    };
  if (chemistryStep === 2)
    return {
      title: 'Колебания орбиты',
      summary: 'Нагрев меняется',
      hint:
        w.kind !== 'rocky'
          ? 'Из-за соседних планет нагрев меняется. На глубине перепады слабее.'
          : 'Каменистый сосед меняет вытянутость нашей орбиты. ' +
            notes.rocky +
            ' сильнее сказываются на мелководье.',
      apply: (choice: number) => (choice === 1 ? {} : { stability: -3 * rocky }),
    };
  if (chemistryStep === 3)
    return {
      title: icy ? 'Ледяная бомбардировка' : 'Гравитация гиганта',
      summary: icy ? 'Удары приносят воду' : giant < 0 ? 'Меньше обломков' : 'Больше обломков',
      hint: icy
        ? 'С дальних орбит к нам летят ледяные тела. Они приносят воду, но сильные удары разрушают молекулы.'
        : 'Газовый гигант ' + notes.giant.toLowerCase() + '. Других ледяных планет поблизости нет.',
      apply: (choice: number) =>
        choice === 0
          ? { stability: -3 * icy - 2 * giant, concentration: 3 * icy }
          : choice === 1
            ? { stability: -2 * giant }
            : {},
    };
  if (chemistryStep === 7)
    return {
      title: 'Перепады нагрева',
      summary: w.kind === 'rocky' ? 'Отмели могут пересохнуть' : 'Вода может замёрзнуть',
      hint:
        w.kind !== 'rocky'
          ? 'Перепады нагрева мешают сохранить жидкую воду.'
          : 'Из-за влияния каменистого соседа меняется нагрев отмелей. Полное высыхание опаснее обычного.',
      apply: (choice: number) => (choice === 2 ? { stability: -4 * rocky } : {}),
    };
  if (era === 'comet')
    return {
      title: 'Кометный шлейф',
      summary: icy ? 'За кометой летят льдины' : giant < 0 ? 'Меньше обломков' : 'Больше обломков',
      hint:
        (icy ? 'За кометой тянется поток льда. ' : '') +
        'Газовый гигант ' +
        notes.giant.toLowerCase() +
        '. Отклонить всю группу безопаснее.',
      apply: (choice: number) => (choice === 1 ? { vitality: -3 * (icy + giant), ecosystem: -2 * icy } : {}),
    };
  if (chemistryStep === -1 && era === 'climate')
    return {
      title: 'Смена климата',
      summary: 'Оседлые виды под угрозой',
      hint: 'Каменистый сосед усиливает перепады нагрева. Оседлым популяциям труднее пережить смену климата.',
      apply: (choice: number) => (choice === 2 ? { vitality: -5 * rocky } : {}),
    };
}
