import { atmosphere, type System } from '../world.ts';

// Gameplay thresholds for vulnerable water reservoirs, not absolute temperatures.
export function orbitalClimate(w: System, path: readonly number[]) {
  if (w.kind === 'icy') {
    if (!w.tidalHeat && w.flux < 0.14 && w.volcanism === 0 && path[1] !== 1 && path[0] !== 0)
      return {
        risk: 'freeze',
        summary: 'Без тепла из недр трещины промерзают.', hint: 'На этой далёкой орбите трещины промерзают. Сохрани тепло недр или открой горячие источники.',
        loss: 'Вдали от звезды вода в трещинах замёрзла. Тепла из недр не хватило.',
      } as const;
    return {
      summary: 'На дне тепло поддерживает химические реакции.', hint: 'Свет почти не проникает под лёд. Источники тепла на дне могут поддерживать химические реакции.',
    };
  }
  if (w.kind === 'giant') {
    if (w.flux < 0.3)
      return {
        risk: 'freeze',
        summary: 'Капли замерзают у верхней границы облаков.', hint: 'Звезда слабо нагревает облака. У верхней границы капли замерзают, глубже они остаются жидкими.',
        loss: 'У верхней границы облаков капли замёрзли. Реакции в жидкой воде прекратились.',
      } as const;
    return { summary: 'В тёплых облаках капли остаются жидкими.', hint: 'Свет прогревает верхние облака. В тёплом слое капли могут оставаться жидкими.' };
  }
  const air = atmosphere(w, path);
  const warming = air.gas === 0 ? 0 : Math.min(0.35, air.pressure * 0.09);
  const heat = w.flux + warming + (w.tidalHeat ? 0.08 : 0);
  if (heat > 1.55)
    return {
      risk: 'heat',
      summary: 'Мелкие водоёмы быстро испаряются.', hint: 'Сильный нагрев грозит испарением мелких водоёмов. Глубокие бассейны дольше сохранят воду.',
      loss: 'Звезда слишком сильно нагревала мелкие водоёмы. Вода испарилась до того, как успела накопиться органика.',
    } as const;
  if (heat < 0.56)
    return {
      risk: 'freeze',
      summary: 'Подо льдом глубоких водоёмов может сохраниться вода.', hint: 'Звезда даёт мало тепла. Мелкие водоёмы промерзают, а подо льдом глубоких бассейнов вода может сохраниться.',
      loss: 'Слабого нагрева на этой орбите не хватило. Мелкие водоёмы промёрзли до дна.',
    } as const;
  return { summary: 'Нагрев позволяет воде оставаться жидкой.', hint: 'При таком нагреве после остывания коры на поверхности может сохраниться жидкая вода.' };
}

export function selectionClimateHint(world: System) {
  const climate = orbitalClimate(world, []);
  const beyondIce = world.candidates.some((body) => body.kind === 'icy' && body.slot < world.slot);
  if (world.kind !== 'rocky' || !beyondIce) return climate.hint;

  const formation = 'Ледяная соседка ближе к звезде, но эта планета ещё хранит тепло столкновений. Её поверхность пока расплавлена.';
  return climate.risk === 'freeze'
    ? formation + ' Когда кора остынет, мелкие водоёмы могут промёрзнуть до дна.'
    : formation + ' ' + climate.hint;
}

export function waterLoss(w: System, path: readonly number[]) {
  const climate = orbitalClimate(w, path);
  const reservoir = path[2];
  if (!climate.risk || reservoir === 1 || reservoir === -1) return;
  if (w.kind !== 'rocky') return reservoir === 0 ? climate.loss : undefined;
  if (climate.risk === 'freeze' || reservoir === 2 || w.water === 0 || w.flux > 2) return climate.loss;
}

export function coldStress(w: System) {
  return Math.max(0, 0.6 - w.flux) * (2 - w.volcanism) * (w.tidalHeat ? 0.65 : 1);
}

// Balance units per exposure during early chemistry. Deep reservoirs shield
// organics, but cannot undo the loss of atmospheric gases on rocky worlds.
export function stellarStress(w: System, path: readonly number[]) {
  const deep = path[2] === 1;
  const ice = w.kind === 'icy';
  const pressure = atmosphere(w, path).pressure;
  const retention = w.kind === 'rocky' ? Math.min(1, pressure * w.gravity / 15) : 1;
  const activity = w.star.type === 'M' ? 6 + w.flares : w.star.type === 'K' ? w.flares * 0.6 : w.flares * 2;
  const exposure = Math.sqrt(w.flux);
  const erosion = activity * (1 - retention) * exposure;
  const radiation = (activity + w.star.uv * 7) * exposure;
  const shielding = ice ? (deep ? 0 : 0.2) : (deep ? 0.6 : 1) * (path[4] === 2 ? 0.45 : 1);
  return {
    stability: Math.round(6 * (erosion + radiation * shielding)),
    energy: Math.round(coldStress(w) * (deep ? 5 : 8)),
  };
}
