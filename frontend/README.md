# Frontend

Фронтенд в `develop` работает на React, TypeScript и Vite. Для рабочего запуска используйте корневой Docker Compose. Сборка устанавливает npm-зависимости из lock-файла, запускает проверки и копирует результат в контейнер Nginx.

```sh
docker compose up --build -d
```

## Страницы и компоненты

- `/#market-catalog` — витрина. Каноническая ссылка на каталог — `/#market-catalog`.
- `/account/` — кабинет. Секции доступны по текущим ссылкам, например `/account/#listings`.
- `/messages/` — сообщения. Хеш указывает на выбранный чат. Старый `/#messages` перенаправляет в сообщения.

Размещайте компоненты конкретного раздела рядом с его входной страницей. В общую папку выносите компоненты и модель только при фактическом переиспользовании. Состояние формы или списка принадлежит компоненту, который связывает эти части экрана. Существующий CSS подключается из точки входа. Для загрузок, поиска и операций сохраняйте состояния ожидания, ошибки и пустого результата.

## Проверки

[Workflow GitHub Actions](../.github/workflows/frontend.yml) запускается при создании или обновлении PR в `develop` и при пуше в `develop`.

- Docker запускает тесты из `frontend/tests/`, проверку типов и production-сборку Vite.
- Playwright открывает собранный сайт в Chromium и выполняет сценарии из `frontend/browser-tests/`, включая навигацию, формы кабинета и отправку сообщений.

На GitHub результат и логи доступны на вкладке **Checks** в PR. Чтобы воспроизвести проверки из корня проекта:

```sh
docker compose -f compose.backend.yaml up --build -d
docker compose -f compose.backend.yaml exec backend python manage.py migrate
docker build --target browser-checks --tag funpay-browser-checks frontend
docker run --rm --init --network "container:$(docker compose -f compose.backend.yaml ps -q frontend)" funpay-browser-checks
```

[Правила дизайна](DESIGN.md) · [Запуск и PyCharm](../README.md)

## Рабочая папка проекта

Работа над FunPay 2.0 ведётся только в `/Users/yaroslavmanko/PycharmProjects/FunPay_2.0`. Создавать исходные файлы, рабочие копии, временные файлы и папки для этой работы разрешено только внутри этой папки. Не создавать дополнительные рабочие копии Git, папки или файлы проекта в каталогах Codex и любых других местах вне указанного проекта. Ветки переключаются в основной рабочей папке с сохранением существующих изменений пользователя.
