# Научный словарь

В меню игры доступно 70 статей, по десять на каждый эпизод. Заголовки разделов соответствуют названиям эпизодов. До начала первого эпизода словарь скрыт. С началом каждого эпизода открывается его раздел. Список, поиск и подсветка показывают только текущий и пройденные эпизоды этой партии. Сначала развёрнут текущий раздел. Нажатие на заголовок сворачивает или разворачивает его. Поиск раскрывает совпадения, а очистка запроса возвращает прежний вид списка. Определение и пояснение видны сразу. Нажатие на подчёркнутое слово показывает карточку. «Понятно» закрывает её, а «Все термины» открывает общий список. При возврате из карточки к списку сохраняются запрос и положение прокрутки.

## Материалы для проверки определений

| Эпизод | Материалы |
|---|---|
| I | [Происхождение жизни, NASA](https://science.nasa.gov/astrobiology/learning-resources/alp/where-life-got-started/), [клеточные мембраны](https://openstax.org/books/biology-2e/pages/5-1-components-and-structure), [нуклеиновые кислоты](https://openstax.org/books/biology-2e/pages/3-5-nucleic-acids) |
| II | [Генетический словарь NHGRI](https://www.genome.gov/genetics-glossary), [клетки](https://openstax.org/books/biology-2e/pages/4-1-studying-cells), [естественный отбор](https://openstax.org/books/biology-2e/pages/18-1-understanding-evolution) |
| III | [Экосистемы](https://openstax.org/books/biology-2e/pages/46-1-ecology-of-ecosystems), [нейроны](https://openstax.org/books/biology-2e/pages/35-1-neurons-and-glial-cells) |
| IV | [Поведение животных и обучение](https://openstax.org/books/biology-2e/pages/45-7-behavioral-biology-proximate-and-ultimate-causes-of-behavior), [границы выводов по поведению](mind-science.md) |
| V | [Элементы культуры](https://openstax.org/books/introduction-sociology-3e/pages/3-2-elements-of-culture), [традиции и общество](community-science.md) |
| VI | [Разнообразие обществ](https://openstax.org/books/introduction-sociology-3e/pages/4-1-types-of-societies), [поселения и хозяйство](foundation-science.md) |
| VII | [Транзиты](https://science.nasa.gov/exoplanets/whats-a-transit/), [орбиты](https://www.nasa.gov/learning-resources/for-kids-and-students/what-is-an-orbit/), [электромагнитный спектр](https://openstax.org/books/astronomy-2e/pages/5-2-the-electromagnetic-spectrum), [условности финалов](finale-science.md) |

## Обновление

В src/locales/glossary лежат три локализации с одинаковыми ключами. Поле aliases содержит формы слова для поиска и подсветки. В каждом текстовом блоке подсвечиваются первые два разных термина. Для составных понятий выбирается более длинное совпадение. Статус гипотезы или игрового допущения для особых случаев задаётся в src/ui/Glossary.tsx. Проверить согласованность переводов и сопоставление слов можно командой `node --experimental-strip-types --test tests/glossary.test.mjs`.

## Проверка содержания и понятности

Проверены краткие и подробные тексты всех 70 статей на русском, английском и китайском. В 31 статье уточнили смысл или пример хотя бы на одном языке. В русской версии медианная длина определения составила 8 слов, пояснения — 12 слов при подсчёте по пробелам. Длина помогает заметить перегруженные карточки. Она не показывает, понял ли подросток смысл.

| Эпизод | Что уточнили | Дополнительные источники |
|---|---|---|
| I | Заряд молекулы, функции РНК, гипотетический характер протоклетки, отличие катализатора от катализа | [IUPAC](https://goldbook.iupac.org/terms/view/M04002), [NHGRI](https://www.genome.gov/genetics-glossary/Ribonucleic-Acid-RNA), [NASA](https://science.nasa.gov/astrobiology/learning-resources/alp/life-competes-and-evolves/) |
| II | Передача мутаций потомкам, отбор на примере окраски бабочек, разные исходы симбиоза | [NHGRI](https://www.genome.gov/sites/default/files/media/files/2022-05/NHGRI-Talking-Glossary.pdf), [OpenStax о связях видов](https://bio.libretexts.org/Bookshelves/Introductory_and_General_Biology/Concepts_in_Biology_%28OpenStax%29/19%3A_Population_and_Community_Ecology/19.04%3A_Community_Ecology) |
| III | Изменения в ряду поколений, связь адаптации с выживанием и размножением, масштаб времени вымираний | [OpenStax об эволюции](https://openstax.org/books/biology-2e/pages/18-1-understanding-evolution) |
| IV | Устойчивость результата обучения, примеры сигнала и узнавания себя в зеркале | [OpenStax об обучении](https://openstax.org/books/organizational-behavior/pages/4-1-basic-models-of-learning) |
| V | Статус в группе, неписаные правила, разные функции совета | [OpenStax о культуре](https://openstax.org/books/introduction-sociology-3e/pages/3-section-summary) |
| VI | Условность игрового этапа цивилизации, одомашнивание и приручение, примеры работы и превращения энергии | [Смитсоновский институт](https://ssec.si.edu/sites/default/files/Biotech-guide.pdf#page=39), [OpenStax о работе](https://openstax.org/books/college-physics/pages/7-1-work-the-scientific-definition) |
| VII | Время прохождения сигнала туда и обратно, период обращения планеты, давление света, гипотетическая цифровая копия | [NASA о радиосвязи](https://science.nasa.gov/learn/basics-of-space-flight/glossary/), [NASA о солнечном парусе](https://science.nasa.gov/wp-content/uploads/2023/09/Solar_Sails_Activity.pdf#page=6) |

Для проверки с подростками стоит закрывать карточку после чтения и предлагать новую ситуацию. Например, «Если зонд в трёх световых годах от нас сразу ответит, когда придёт ответ?» или «Стал ли ручной волк домашним видом?» Важно услышать объяснение своими словами. Такую проверку с игроками пока не проводили.
