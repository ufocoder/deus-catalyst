# Запуск Deus Catalyst на эмуляторе Android в macOS

Для проверки готового APK достаточно Android Studio с эмулятором и SDK Platform-Tools. Чтобы запустить APK, не нужно собирать проект или иметь ключ подписи. [Сборка приложения из исходников](../tauri/README.md).

## 1. Установить эмулятор

1. Скачайте [Android Studio](https://developer.android.com/studio) для своего процессора. Откройте DMG, перенесите Android Studio в «Программы», запустите и пройдите мастер установки.
2. В стартовом окне выберите **More Actions → SDK Manager**. Если открыт проект, выберите **Tools → SDK Manager**. Запишите путь **Android SDK Location**. На Mac обычно это `$HOME/Library/Android/sdk`.
3. Во вкладке **SDK Tools** выберите **Android Emulator** и **Android SDK Platform-Tools**, нажмите **Apply** и дождитесь установки.
4. На стартовом экране откройте **More Actions → Virtual Device Manager** или в проекте **View → Tool Windows → Device Manager**. Нажмите **+ → Create Virtual Device**, выберите телефон, например Pixel 6, и нажмите **Next**.
5. На Mac с Apple Silicon выберите **Android 16 (API 36), ARM 64 v8a**. Скачайте образ, если он ещё не установлен. Назовите устройство `Deus_API_36` и нажмите **Finish**. Запустите кнопкой ▶ и дождитесь домашнего экрана.

APK v1.1.6 содержит библиотеки `arm64-v8a` и `armeabi-v7a`. На Intel Mac образ x86_64 без трансляции ARM выдаст `INSTALL_FAILED_NO_MATCHING_ABIS`. Для проверки того же APK используйте Android-устройство с ARM или образ с поддержкой трансляции ARM.

## 2. Установить и запустить игру

В [GitHub Releases](https://github.com/ufocoder/deus-catalyst/releases) откройте нужную версию и скачайте файл с расширением `.apk` из **Assets**. Для проверки [подписанного v1.1.6](https://github.com/ufocoder/deus-catalyst/releases/download/v1.1.6/deus-catalyst-1.1.6.apk) перетащите APK из Finder на экран запущенного эмулятора. После установки проведите вверх по домашнему экрану и откройте **Deus Catalyst**.

### Через Terminal

Укажите путь из SDK Manager, если он отличается от стандартного. Выполните в Terminal. Для постоянного доступа эти две строки можно добавить в `~/.zshrc`.

```sh
export ANDROID_HOME="$HOME/Library/Android/sdk"
export PATH="$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$PATH"
```

Если устройство ещё не запущено, проверьте его имя и запустите.

```sh
emulator -list-avds
emulator -avd Deus_API_36 &
```

После загрузки выполните `adb devices`. Скопируйте идентификатор нужного эмулятора со статусом `device`. В примере это `emulator-5554`. Если APK скачан в другую папку, измените путь.

```sh
export ANDROID_SERIAL=emulator-5554
APK="$HOME/Downloads/deus-catalyst-1.1.6.apk"
PKG=tech.ufostation.deuscatalyst
adb install -r "$APK"
adb shell am start -W -n "$PKG/.MainActivity"
adb shell dumpsys package "$PKG" | grep -E 'versionCode=|versionName=|primaryCpuAbi='
```

Успешная установка выводит `Success`, запуск — `Status: ok`. Для v1.1.6 ожидаются `versionName=1.1.6` и `versionCode=1001006`. Проверьте, что открылся выбор языка.

С v1.1.6 используется пакет `tech.ufostation.deuscatalyst`. Версии до v1.1.6 с пакетом `io.github.ufocoder.deuscatalyst` остаются отдельным приложением со своими сохранениями. Для запуска нужной версии используйте команду с `$PKG` выше.

Опция `-r` сохраняет данные при совместимом обновлении. Если появляется `INSTALL_FAILED_UPDATE_INCOMPATIBLE`, проверьте подпись предыдущей сборки. Для чистого теста создайте другой эмулятор. Удаление приложения или **Wipe Data** удалит локальные сохранения.

## 3. Проверка перед RuStore

- На чистом устройстве включите авиарежим и отключите Wi-Fi до первого запуска. Выберите русский язык, сложность, систему и планету.
- Нажмите по центру «Начать эпизод», примите решение и запомните название планеты, возраст и показатели. Проверьте возврат с экрана выбора через системную кнопку «Назад».
- Принудительно закройте игру и запустите её снова. После выбора языка нажмите «Продолжить историю» и сравните состояние с предыдущим ходом.

```sh
adb shell am force-stop "$PKG"
adb shell am start -W -n "$PKG/.MainActivity"
```

- Проверьте навигацию жестами и тремя кнопками в настройках Android. Поверните устройство в обе ориентации. Проверьте доступность нижних кнопок, видимость шкал и вариантов ответа.
- Для проверки обновления установите предыдущую подписанную версию с тем же именем пакета, сделайте ход, затем установите новую командой `adb install -r` и проверьте продолжение.
- При проблемах сохраните снимок экрана и журнал аварий. Чтобы завершить работу эмулятора, выполните `adb emu kill`.

```sh
adb exec-out screencap -p > "$HOME/Desktop/deus-android.png"
adb logcat -d -b crash
```

### Регрессионная проверка после v1.1.4

В v1.1.4 на Android 16 AOSP, ARM64, 1080 × 2340, 420 dpi, WebView 133 при трёхкнопочной навигации панель Android перекрывает «Начать эпизод» и «Принять решение». Нажатие по центру первой кнопки отправляет на домашний экран. При жестовой навигации в портретной ориентации ход доступен. В альбомной ориентации на экране «Риск перегрева атмосферы» шкалы перекрывают третий вариант ответа. Повторите обе проверки после исправления.

Справка Android Developers — [установка Android Studio](https://developer.android.com/studio/install), [создание виртуального устройства](https://developer.android.com/studio/run/managing-avds), [запуск из терминала](https://developer.android.com/studio/run/emulator-commandline), [команды ADB](https://developer.android.com/tools/adb).
