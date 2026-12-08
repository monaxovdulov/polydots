# Agent Rules

## Источники правды
- Поведение продукта: `product-spec/` (`00-global.md`, `business/*.md`, `ux/*.md`).
- Технические ограничения: все файлы в `adr/` (секция «Жёсткое правило для агентов» обязательна).
- Отсутствие фичи в `product-spec/` НЕ значит, что код лишний (для непокрытого правда = код и тесты).
- Правило с `[WIP]` ещё не реализовано; снимай `[WIP]` только после зелёного теста с его ID.

## Ссылки (строго снизу вверх)
`src/__specs__ → ux/ → business/ → 00-global.md`.
Запрещено писать имена функций, интерфейсов, SQL-таблиц, экранов и пути к тестам в `business/` и `00-global.md`.

## Границы
- **Красная зона (не менять без явного указания и `--allow-red-zone`):**
  `package.json`, `package-lock.json`, `pnpm-lock.yaml`, `tsconfig.json`, `scripts/guard.sh`, `rules.yaml`, `packages/protocol/`, `packages/runtime-pi-durable/`, `src/memory/schema*`, `packages/core/src/memory/schema*`, `src/policy/`, `packages/core/src/policy/`, `packages/node-daemon/src/sandbox/`, `*/migrations/*`.
- **Эталоны (копируй стиль только отсюда):**
  - `src/memory/memoryCore.ts` — доменный модуль на `node:sqlite`
  - `src/__specs__/memory.spec.ts` — исполняемая спека Given/When/Then
  - `src/__specs__/helpers/memoryDriver.ts` — Driver-хелпер
  - `product-spec/business/memory.md` — доменная спека
  - `adr/001-pi-durable-over-temporal.md` — формат ADR

## Обязательные правила
- Перед созданием нового компонента/хелпера проверь и перечисли 2–3 существующих аналога.
- Запрещены `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, `as any`, `it.skip`/`test.skip`, пустые `catch {}`, тихие фолбэки при записи, ослабление `expect` и установка пакетов в обход lockfile.
- Внутри `surfaces/` запрещён прямой импорт `node:sqlite`, `packages/core`, `packages/runtime-pi-durable`, `packages/adapters` и `packages/node-daemon`.
- При противоречии между кодом и спекой — остановись и вынеси вопрос (Вариант А / Вариант Б / рекомендация).
- Задача не сдана, пока `npm run guard` (или `bash scripts/guard.sh`) не вернёт OK.
