# Svarik — PWA

Аналог Duolingo для сварки: уроки с заданиями (quiz / visual / matching), справочник, профиль со статистикой. HTML5 + CSS3 + Vanilla JS, без фреймворков и сборки.

## Структура

```
svarik-pwa/
├── index.html          # SPA-разметка (вкладки, экраны урока)
├── style.css           # тёплая оранжевая тема, mobile-first
├── script.js           # логика приложения
├── manifest.webmanifest# PWA-манифест
├── sw.js               # service worker (офлайн-кэш)
├── data/
│   ├── meta.json       # список уроков и глав
│   ├── lessons/        # lesson-XX.json — вопросы уроков
│   └── reference/      # chapter-XX.json — главы справочника
├── icons/              # иконки PWA
└── images/             # иллюстрации заданий и справочника
```

## Запуск

Нужен любой статический HTTP-сервер (fetch не работает по file://):

```bash
npx serve .
# или
python3 -m http.server 8080
```

Открыть http://localhost:8080. На телефоне — «Добавить на главный экран» (PWA).

## Прогресс

Хранится в localStorage: пройденные уроки, искры, серия дней, прочитанные главы. Очистка — через настройки браузера (удаление данных сайта).

## Контент

Контент расширяется правкой JSON-файлов в `data/` — код менять не нужно. Типы вопросов: `quiz`, `visual` (картинки/hotspots), `matching` (сопоставление).

