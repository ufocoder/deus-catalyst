# Разработка Deus Catalyst

Игра работает в браузере. Для разработки нужны Node.js 22.12 или новее в ветке 22 и npm. Все команды выполняются из корня репозитория.

## Локальный запуск

```sh
npm ci
npm run dev
```

Откройте адрес из терминала, обычно [localhost:5173](http://localhost:5173/). В корне находится выбор языка. По адресам `/ru/`, `/en/` и `/zh/` открывается игра. После изменения зависимостей повторите `npm ci`.

## Проверки

| Задача | Команда |
| --- | --- |
| Все тесты | `npm test` |
| Только сохранения | `node --experimental-strip-types --test tests/progress.test.mjs` |
| Только ход цивилизации | `node --experimental-strip-types --test tests/cityTurn.test.mjs` |
| Проверка типов и сборка для GitHub Pages | `npm run build -- --base=./` |
| Просмотр последней сборки из `dist/` | `npm run preview` |

Перед отправкой изменений запускайте тесты и сборку. Тесты Node выполняют TypeScript без проверки типов. Сборка запускает `tsc -b`, затем Vite. В [CI](../.github/workflows/pages.yml) сборка из `main` публикуется на GitHub Pages.

### Как быстро проверить эпизод

Добавьте путь к адресу сервера. Для тестового прохождения нужны оба параметра `debug=1` и `episode`. Игра воспроизведёт предыдущие эпизоды по заданным решениям. Автосохранение партии в этом режиме отключено.

| Путь | Что откроется |
| --- | --- |
| `/ru/?debug=1&episode=4` | Начало эпизода «Возникновение разума» |
| `/en/?debug=1&episode=6&result=complete` | Итоги шестого эпизода на английском |
| `/ru/?debug=1&episode=7&way=bio` | Биологический путь |
| `/ru/?debug=1&episode=7&result=flight` | Финал с ракетой |
| `/ru/?debug=1&episode=7&result=lastOrder` | Финал с ИИ |
| `/zh/?debug=1&episode=7&result=nature-starborn` | Космический вид на упрощённом китайском |

Параметры разбирает [preview.ts](../src/game/preview.ts). Для проверки обычного сохранения откройте игру без параметров в отдельном профиле браузера, сделайте ход, обновите страницу и продолжите игру. Сверьте показатели, журнал и текущий вопрос. При смене языка проверьте также перевод записей.

Для проверки офлайн-режима запустите `npm run preview` после сборки. Откройте локализованную страницу на localhost, дождитесь установки service worker в DevTools → Application, перезагрузите страницу, включите Offline в Network и обновите её ещё раз. Верните сеть после проверки.

## Где менять код

| Что меняется | С чего начать |
| --- | --- |
| Экраны и переходы | [App.tsx](../src/App.tsx) загружает игру, [GameScreen.tsx](../src/GameScreen.tsx) выбирает экран, [createGame.ts](../src/game/createGame.ts) управляет состоянием партии |
| Планеты и эволюция | [world.ts](../src/world.ts), [сценарии](../src/scenarios/), расчёт хода в [turn.ts](../src/game/turn.ts) |
| Разум, общины, цивилизации | `src/game/mind.ts`, `community.ts`, `foundation.ts`, `civilizations.ts`. Прогнозы последствий в `scoreRecovery.ts` |
| Технологический путь | [society.ts](../src/society.ts) задаёт решения и эффекты, [cityTurn.ts](../src/game/cityTurn.ts) формирует результат хода, [Civilization.tsx](../src/Civilization.tsx) показывает выбор |
| Тексты и графика | [Словари](../src/locales/) для трёх языков, компоненты в `src/ui/`, отрисовка на Canvas в `src/render/` |
| Сохранения | [progress.ts](../src/game/progress.ts) читает и обновляет формат `deus.story.v1`, [localizeProgress.ts](../src/game/localizeProgress.ts) переводит старые записи |

При добавлении поля в сохранение проверьте загрузку старой партии и повтор эпизода из контрольной точки. Номер главы `checkpoint.number` принимает значения от 1 до 7. Поле `episode` в старом формате различает только два набора шагов ранней эволюции.

## Для чего нужна папка scripts

Плагины подключены в [vite.config.ts](../vite.config.ts). Сборка создаёт файлы в `dist/` заново.

| Файл | Назначение |
| --- | --- |
| [pages.ts](../scripts/pages.ts) | Генерирует страницы языков, метаданные, манифесты и sitemap. Для другого адреса сайта задайте `VITE_PROJECT_URL` перед сборкой |
| [languages.html](../scripts/languages.html) | Шаблон экрана выбора языка по адресу `/` |
| [privacy.ts](../scripts/privacy.ts) | Формирует статические страницы `/privacy/<язык>.html` из `src/locales/privacy/` |
| [pwa.ts](../scripts/pwa.ts) | При сборке вычисляет версию ресурсов и создаёт `dist/sw.js` |
| [worker.js](../scripts/worker.js) | Шаблон service worker для обновлений и офлайн-кеша |
| [star-outcomes.mjs](../scripts/star-outcomes.mjs) | Сравнивает достижение первой клетки у разных классов звёзд на 5000 одинаковых наборах исходных условий |

Симуляция баланса запускается отдельно командой `node --experimental-strip-types scripts/star-outcomes.mjs`. Фиксированная последовательность случайных чисел позволяет сравнивать результаты до и после правки.
