# Deus Catalyst для Android и настольных ОС

Оболочка Tauri 2 использует игру из родительского каталога. У сайта остаются свои зависимости, команда `npm run build`, каталог `dist/` и публикация на Pages. Для работы с сайтом этот пакет устанавливать не нужно.

[Установка эмулятора Android на macOS и запуск подписанного APK](../docs/android-emulator.md)

## Подготовка

В корне репозитория выполните команды с Node.js 22 и установленным Rust stable.

```sh
npm ci
cd tauri
npm ci
```

При установке Tauri CLI генерирует иконки из `public/icon-512.png`. После замены исходника выполните `npm run icons` и заново инициализируйте Android-проект.

## Локальная проверка

Из каталога `tauri/` запустите следующие команды.

```sh
npm run frontend
npm test
```

Первая команда собирает игру в `tauri/dist/`. Вторая с помощью установленного Google Chrome проверяет запуск всех трёх языков без внешних запросов и обработку имитации кнопки «Назад». Для запуска в системном WebView выполните `npm run desktop`. Понадобятся [системные зависимости Tauri](https://v2.tauri.app/start/prerequisites/).

Игра встроена в приложение. Установка PWA и регистрация service worker отключены. Сохранения живут в хранилище WebView отдельно от браузера. Для обновлений сохраняйте идентификатор `tech.ufostation.deuscatalyst`, схему HTTPS и ключ подписи.

## Android

С v1.1.6 имя пакета совпадает с карточкой предзаказа RuStore — `tech.ufostation.deuscatalyst`. Версии v1.1.4 и v1.1.5 использовали `io.github.ufocoder.deuscatalyst`. Android установит новую игру отдельно. Сохранения старого приложения автоматически не переносятся. Ключ подписи и имя записи в Связке ключей остаются прежними.

Если вы уже собирали версию до 1.1.6, перед `android:init` перенесите каталог `src-tauri/gen/android` за пределы проекта в резервную копию. При инициализации Tauri создаст проект с идентификатором из `src-tauri/tauri.conf.json`. Скрипт `install-activity.mjs` установит `MainActivity.kt` и добавит в манифест обработку смены системной навигации. Для существующего проекта 1.1.6 запустите `node install-activity.mjs` из каталога `tauri/` перед сборкой.

Установите JDK 17, Android SDK с Platform 36, Build Tools 36.0.0, NDK 28.2.13676358 и platform-tools. Задайте JAVA_HOME, ANDROID_HOME и NDK_HOME. В каталоге `tauri/` выполните команды ниже.

```sh
npm run android:init
npm run android:dev
```

Первая команда создаёт локальный Gradle-проект в `src-tauri/gen/android`. Вторая запускает отладочную версию на подключённом устройстве или эмуляторе. Для сборки APK под ARM64 и ARMv7 выполните следующую команду.

```sh
npm run android:build -- --target aarch64 armv7 --config '{"version":"1.1.7"}'
```

Замените пример версии на нужную. Результат находится в `src-tauri/gen/android/app/build/outputs/apk/`. Минимальный уровень Android API — 26. Перед установкой релизный APK нужно подписать.

## Сборка для RuStore

### Новый релиз через GitHub

На проверенном коммите в корне проекта выполните команды ниже. Замените `v1.1.6` на следующий свободный тег. Убедитесь, что все нужные изменения вошли в коммит.

```sh
git switch main
git pull --ff-only
git status
npm test && npm run build -- --base=./
```

После успешных проверок отправьте ветку и тег.

```sh
tag=v1.1.6
git tag -a "$tag" -m "$tag" && git push --atomic origin main "refs/tags/$tag"
```

1. Проверьте два независимых запуска в [Actions](https://github.com/ufocoder/deus-catalyst/actions). **Deploy to GitHub Pages** создаёт GitHub Release и публикует сайт. **Android APK for RuStore** собирает APK, проверяет подпись, имя пакета, `versionName` и `versionCode` готового APK и прикрепляет файл к опубликованному релизу. Версия берётся из тега. Устанавливать Android SDK на свой компьютер для этого не нужно.
2. Когда задача `publish` завершится, откройте [Releases](https://github.com/ufocoder/deus-catalyst/releases) и в разделе **Assets** скачайте `deus-catalyst-1.1.6.apk`. Копия в ZIP остаётся в **Actions → Artifacts**. Для проверки обновления установите поверх предыдущей версии с тем же именем пакета и проверьте сохранения.
3. В [RuStore Консоли](https://console.rustore.ru/) выберите приложение или создайте карточку при первой публикации. Загрузите подписанный APK, укажите изменения и отправьте версию на модерацию. [Инструкция RuStore](https://www.rustore.ru/help/developers/publishing-and-verifying-apps/app-publication/new-version-app).

### Повторная сборка опубликованной версии

В [Android APK for RuStore](https://github.com/ufocoder/deus-catalyst/actions/workflows/android.yml) выберите **Run workflow**, ветку `main` и заполните `release_tag`, например `v1.1.6`. Используется workflow из main и исходный код игры из тега. Сайт не меняется. Если APK отсутствует в релизе, он будет добавлен. При совпадении контрольной суммы повторная загрузка пропускается. Если файл с таким именем отличается, публикация остановится без замены оригинала. Через GitHub CLI это делается одной командой.

```sh
gh workflow run android.yml --ref main -f release_tag=v1.1.6
```

При ручном запуске на ветке с пустым полем получится `-unsigned.apk` с версией из `tauri/package.json`. Для новой версии в RuStore увеличьте номер и выпустите новый тег. Tauri вычисляет versionCode по формуле `major × 1000000 + minor × 1000 + patch`.

### Локальная подпись на Mac

Если нужна локальная сборка без GitHub Actions, сначала выполните команды раздела Android с нужной версией. В каталоге `tauri/` запустите в Bash или Zsh следующий блок. Файл ключа и запись в Связке ключей должны уже существовать.

```sh
(
  set -euo pipefail
  export PATH="$ANDROID_HOME/build-tools/36.0.0:$PATH"
  apk=$(find src-tauri/gen/android/app/build/outputs/apk -name '*-release-unsigned.apk')
  test -f "$apk"
  work=$(mktemp -d)
  trap 'rm -f "$work/aligned.apk"; rmdir "$work"' EXIT
  zipalign -P 16 -f 4 "$apk" "$work/aligned.apk"
  pass=$(security find-generic-password -a deus-catalyst -s io.github.ufocoder.deuscatalyst.release -w)
  encoded=$(base64 < "$HOME/.android/keys/deus-catalyst-release.jks" | tr -d '\n')
  KEYSTORE="$encoded" KEY_ALIAS=deus-catalyst STORE_PASSWORD="$pass" KEY_PASSWORD="$pass" \
    bash signing/sign-apk.sh "$work/aligned.apk" "$work/release.apk"
  aapt2 dump badging "$work/release.apk" | grep '^package:'
  mv "$work/release.apk" ./deus-catalyst-release.apk
)
```

### Подпись релиза

Запустите из корня проекта в локальном терминале. Нужны GitHub CLI, JDK и права на настройку секретов в `ufocoder/deus-catalyst`.

```sh
bash tauri/signing/configure.sh
```

Скрипт использует `~/.android/keys/deus-catalyst-release.jks` и псевдоним `deus-catalyst`. Другой путь можно передать первым аргументом. При необходимости выполните вход через браузер. На этом Mac без аргументов пароль читается из Связки ключей (Deus-Catalyst-Android-Release). При явном указании пути введите пароли в терминале со скрытым вводом. Если пароли совпадают, на втором запросе нажмите Enter. Скрипт проверяет отпечаток и пароль ключа до записи секретов. При повторном запуске он заменит значения в GitHub Actions.

| Имя | Значение |
|---|---|
| ANDROID_KEYSTORE_BASE64 | Содержимое хранилища ключей в Base64 |
| ANDROID_STORE_PASSWORD | Пароль хранилища |
| ANDROID_KEY_ALIAS | Псевдоним ключа |
| ANDROID_KEY_PASSWORD | Пароль ключа |

В Git хранится только публичный отпечаток SHA-256 DER-сертификата в `tauri/signing/certificate.sha256`. Подпись выполняется во временном каталоге. Сначала проверяется сертификат из JKS, затем `apksigner verify --print-certs` проверяет целостность APK и скрипт сверяет единственного подписанта с закреплённым отпечатком. При несовпадении проверьте секреты и резервную копию. Смена отпечатка может нарушить обновление уже установленной игры.

Храните резервную копию ключа и пароли отдельно от репозитория. Загрузка в RuStore остаётся ручной. Перед публикацией проверьте на устройстве звук, системную навигацию и сохранение прогресса при обновлении.
