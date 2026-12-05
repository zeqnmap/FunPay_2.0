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
docker compose up --build -d
docker build --target browser-checks --tag funpay-browser-checks frontend
docker run --rm --init --network "container:$(docker compose ps -q frontend)" funpay-browser-checks
```

[План переноса](REACT-MIGRATION.md) · [Правила дизайна](DESIGN.md) · [Запуск и PyCharm](../README.md)
