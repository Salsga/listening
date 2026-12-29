# Подготовка к экзаменам по китайскому

- Listening, уроки 11–23: https://salsga.github.io/listening/
- Basic Chinese, уроки 13–23: https://salsga.github.io/listening/basic/
- Speaking, 150 вариантов: https://salsga.github.io/listening/speaking/
- Тренажёр слов и грамматики (Chinese Vocabulary & Grammar Trainer): https://salsga.github.io/listening/trainer/
- Speaking, повторение за 30 минут перед экзаменом: https://salsga.github.io/listening/final/

Сайт статический, прогресс хранится в браузере.

Картинки в `p/` взяты с Flickr из наборов Open Images и COCO (CC BY 2.0, CC BY-SA 2.0 или без ограничений), обрезаны и переведены в чёрно-белый цвет. Авторы и ссылки: `PCRED` в `pics.js` и раздел «Авторы фотографий» в приложении. Часть картинок нарисована для этого сайта.

Произношение иероглифов в карточках (`a/z*.mp3`): записи дикторов Chen Wang и Yue Tan из набора [Audio-CMN](https://github.com/hugolpz/audio-cmn) (Hugo Pierre Lopez, Nicolas Vion), лицензия [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), собраны в общие файлы. Это не аудио учебника.

Звук в `trainer/a/` (им же пользуется приложение Speaking через `speaking/rec.js`): слова и слоги из того же набора Audio-CMN (CC BY-SA 4.0, обрезаны и собраны в общие файлы), фразы и часть слов синтезированы моделями Matcha-TTS (icefall zh-en и baker) и Kokoro через sherpa-onnx, чтение задано пиньинем. Каждая запись проверена четырьмя распознавателями и двумя моделями звуков с тонами, неподтверждённые перечислены в `AUDX` в `trainer/gen.js`. Файлы версионируются через `?v=N` в `trainer/index.html`: после правок увеличь номер.

Папка `final/` собирается скриптом из `speaking/data-v6.js` и `trainer/`, звук в `final/a/` взят из `trainer/a/` без изменений (те же источники и лицензии). Шрифты: LXGW WenKai (сокращён до нужных иероглифов) и Onest, лицензия SIL OFL 1.1.

Папка `basic/` собирается отдельно, с Listening и Speaking не связана. Порядок черт: hanzi-writer (MIT) и hanzi-writer-data (Make Me a Hanzi, Arphic Public License). Чтение фото работает прямо в браузере: модели PP-OCRv6 small из [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR) (Apache-2.0), запуск через [onnxruntime-web](https://github.com/microsoft/onnxruntime) (MIT). Записи `basic/a/` синтезированы Matcha-TTS через [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) (Apache-2.0), это не живой диктор и не аудио учебника. После первого открытия раздел работает без интернета; чтение фото и звук тоже, если их хотя бы раз открывали онлайн. Оценка почерка и предложений через Claude есть только в версии на claude.ai.
