<p align="center">
  <img alt="PolyDots" src="./assets/banner.jpg" width="760">
</p>

# PolyDots

PolyDots — это открытый, local-first отряд 24/7 агентов («Дотов»), собранный поверх инструментов и протоколов, которые уже доказали свою надёжность.

Главная идея простая: чтобы иметь круглосуточную команду ИИ-помощников, не нужна подписка за \$200 в одном облаке и не нужно отдавать свои файлы, пароли и рабочие процессы одному вендору. Можно закинуть пару долларов на токены DeepSeek, подключить Antigravity, Gemini, Qwen или то, во что ты уже залогинен в `pi` и `bb`. Дешёвые модели спокойно дежурят в фоне, тяжёлый код улетает в любой CLI или ACP-харнесс (`bb`, Pi, Codex, Claude Code, OpenCode, Hermes), а десктопные программы вроде Photoshop, Blender или браузера запускаются по требованию как эфемерные **Tool Pods** — на твоём домашнем ПК, в сети друзей или в посекундном облаке.

Один процесс Node.js. Один локальный файл SQLite. Никакой магии, никаких лишних серверов — спокойно живёт на ноутбуке или самой простой Linux-машине на 4 ГБ ОЗУ.

> **Статус репозитория (старт v0.1):** развёрнуты продуктовые спецификации (`product-spec/`), архитектурные решения (`adr/`), правила работы агентов (`AGENTS.md`), автоматический забор (`scripts/guard.sh`) и эталонный срез памяти (`src/memory/` + `src/__specs__/`). Пакеты монорепы и поверхности собираются поэтапно поверх этих контрактов.

## Быстрый старт

Понадобится **Node.js 22.19+** (в нём уже встроен `node:sqlite`) и любой провайдер моделей или харнесс (`pi`, `bb`, DeepSeek API, Antigravity, Hermes или любой ACP/CLI-агент).

### Локальные проверки (работают уже сейчас)

```bash
npm test                 # прогнать исполняемые спеки (src/__specs__/)
npm run test:memory      # прогнать спеки изоляции и версионирования памяти
npm run hooks:install    # поставить git pre-push хук с автоматическим забором
npm run guard -- --allow-red-zone
```

### Целевой воркфлоу (дорожная карта v0.1)

#### 1. Разверни воркспейс

```bash
npx polydots@latest init my-dots
cd my-dots
```

Мастер создаст стартовый набор Дотов (`scout`, `coder`, `inbox`), подключит твои модели/харнессы и сгенерирует файл правил `rules.yaml`.

#### 2. Подключи то, что у тебя уже есть

<details>
<summary><strong>Модели (DeepSeek, Antigravity, Pi auth, OpenAI-compatible)</strong></summary>

PolyDots автоматически подхватывает авторизацию из `pi` (`~/.pi/agent/auth.json`) — включая Antigravity, Google, Anthropic и OpenAI. Для фоновой разведки достаточно кинуть в `.env` дешёвый API-ключ:

```bash
DEEPSEEK_API_KEY=...
# или любой OpenAI-compatible эндпоинт / прокси
OPENAI_BASE_URL=...
OPENAI_API_KEY=...
```

</details>

<details>
<summary><strong>Харнессы для работы (bb IDE, ACP, Hermes, Codex, Claude Code, OpenCode)</strong></summary>

Если работаешь в `bb` IDE — ставишь провайдер `pi-durable` и тонкую панель PolyDots:

```bash
bb plugin install provider-pi-durable
bb plugin install polydots-surface
```

Если работаешь без `bb` — прописываешь в `polydots.config.json` любой ACP-совместимый агент или локальный CLI:

```json
{
  "harnesses": {
    "default": "acp",
    "coder": { "type": "bb", "provider": "antigravity" },
    "assistant": { "type": "cli", "command": "hermes" }
  }
}
```

</details>

<details>
<summary><strong>Тяжёлые программы как лямбды (Tool Pods и своя нода)</strong></summary>

Если на домашнем ПК (Windows/macOS/Linux) стоит Photoshop, Blender, FFmpeg или локальная GPU — преврати его в ресурс по требованию для своих Дотов (или узкого круга друзей поверх Tailscale/Headscale):

```bash
# На мощном домашнем ПК:
npx polydots node init --allow-pods photoshop-batch,whisper-gpu,browser
npx polydots node up
```

Пока программа не нужна — она не запущена. Дот вызывает MCP-тул → нода поднимает Tool Pod → выполняет задачу → отдаёт артефакт → гасит процесс.

</details>

<details>
<summary><strong>Телефон и экраны (Telegram Mini App + Android Overlay)</strong></summary>

Кинь токен бота в `.env` — работает через long polling, без домена и открытых портов:

```bash
TELEGRAM_BOT_TOKEN=...
POLYDOTS_WS_TOKEN=...
```

- **iOS и Android:** открываешь Telegram Mini App — видишь общую комнату Дотов, память со ссылками на источники и кнопки `Approve / Reject`.
- **Android-оверлей:** ставишь APK, сканируешь QR из `polydots pair` — активный Дот начинает жить поверх приложений (`SYSTEM_ALERT_WINDOW`), выкидывает бабблы на аппрув и принимает голосовые по долгому тапу.

</details>

#### 3. Запускай

```bash
npx polydots up
npx polydots doctor   # проверит SQLite WAL, харнессы, ноды и изоляцию прав памяти
```

Всё. Доты на посту.

## Как выглядят контракты в файлах

Никаких закрытых визуальных конструкторов. Каждый Дот и каждый инструмент — обычный текстовый файл, который лежит в Git и читается глазами за десять секунд.

<details>
<summary><strong><code>dots/scout.md</code> — тихий read-only разведчик на дешёвой модели</strong></summary>

```markdown
---
id: scout
skin: mosaic-crow
mode: read-only
model: deepseek-chat
scopes:
  read: ["project:my-app", "group:team"]
  write: ["project:my-app"]
schedule:
  precheck: "./scripts/check-updates.mjs" # 0 токенов, если ничего не поменялось
  cron: "*/30 * * * *"
escalate_to: chief
---

Присматривай за входящими issues и сообщениями в рабочем чате по `my-app`.

- Группируй повторяющиеся проблемы и всегда крепи ссылку на исходное сообщение.
- Никогда не комментируй, не пушь код и не отправляй сообщения наружу.
- Буди `chief`, только если сломался критичный сценарий или пришло 3+ жалобы.
```

</details>

<details>
<summary><strong><code>dots/coder.md</code> — делегирует реальный код в <code>bb</code> или ACP</strong></summary>

```markdown
---
id: coder
skin: mosaic-cow
mode: supervised
harness: bb
provider: antigravity # или codex, claude-code, pi-durable, любой ACP
scopes:
  read: ["project:my-app"]
  write: ["project:my-app"]
approvals:
  require: ["git.push", "github.publish_pr"]
  allow: ["git.worktree", "test.run", "github.create_draft_pr"]
---

Забирай разобранные баги от `chief`.

1. Поднимай чистый git worktree.
2. Сначала напиши падающий тест, потом минимальный фикс.
3. Верни сводку по диффу и вывод тестов — перед пушем жди аппрув человека.
```

</details>

<details>
<summary><strong><code>pods/photoshop-batch/pod.yaml</code> — эфемерный Tool Pod (scale-to-zero)</strong></summary>

```yaml
id: photoshop-batch
protocol: mcp-stdio
lifecycle: ephemeral      # поднялся -> выполнил вызов -> умер
idle_timeout_sec: 1800    # тёплый кэш 30 минут со скользящим сбросом
concurrency: 1
runtime:
  type: local-bridge      # или docker / vm / fly-machine
  host_os: ["windows", "macos"]
  sandbox:
    fs_mount: "./io-temp" # доступ строго к временной папке задачи
    network: false
tools:
  - name: design.export_psd
    approval: allow
  - name: design.batch_resize
    approval: allow
```

</details>

## Откуда всё это выросло

Почти всё, что нужно для сильной 24/7 агентной системы, в опенсорсе уже сделали и проверили на практике. Проблема одна — эти кирпичи лежат в разных комнатах и не собраны в единую народную экосистему:

- **[Pi](https://github.com/earendil-works/pi)** задал стандарт минималистичного харнесса: *«Подстраивай инструмент под свой воркфлоу, а не наоборот»*. А пакет **`@earendil-works/pi-durable`** показал, что переживать крэши, спать по таймерам и копить входящие события можно в одном локальном `node:sqlite`, без тяжёлых кластеров и оркестраторов.
- **[bb](https://getbb.app)** доказал, что нельзя запираться в одном агенте — пусть один планирует, второй пишет код, третий ревьюит. А плагин [`provider-pi-durable`](https://github.com/VanDalkvist/bb-plugin-provider-pi-durable) закрепил правильную инженерную дисциплину *Thin Bridge*: адаптеры переводят протоколы, а не превращаются в монолитные комбайны.
- **MCP (Model Context Protocol)** и **ACP (Agent Client Protocol)** дали открытые стандарты для подключения любых инструментов и любых coding-агентов без привязки к вендору.
- **Tailscale / Headscale** сделали зашифрованные личные и дружеские mesh-сети делом двух минут, без возни с белыми IP и VPN-конфигами.
- **OpenClaw** и **Hermes** вытащили агентов из вкладок браузера в реальную жизнь и мессенджеры.
- **OpenAI Dots** блестяще сформулировали продуктовую модель: отдавать агенту не разовые промпты, а *постоянные обязанности*, с read-only фоновой разведкой, явными аппрувами и специализированными ролями — но заперли эту модель в своём облаке, своих моделях и дорогих тарифах.
- Боевые опенсорс-агенты **[Ива](https://github.com/smixs/iva-agent)**, **[Мия](https://github.com/ilkruglov/osinara)** и **[Осинара](https://github.com/nyxandro/osinara)** на реальных логах разобрали, как именно ломается память агентов (устаревшие сроки, тёзки, утечка лички в общую группу) и как проверять её честными тестами.

PolyDots ничего из этого не переписывает с нуля. Это тонкий открытый клей, который соединяет проверенные куски в одну систему и отдаёт контроль обратно людям.

## Какие проблемы мы решаем

Я не пытаюсь конкурировать с корпоративными дата-центрами и не строю «ещё один фреймворк, который всех победит». Задача другая — дать открытый стандарт и сборку, которая закрывает пять конкретных проблем, мешающих жить с 24/7 агентами на своих условиях.

### №1: Always-on не должен означать привязку к одной подписке

> «Подстраивай Pi под свой воркфлоу, а не наоборот».
>
> [pi.dev](https://pi.dev)

**Проблема.** Закрытые платформы сажают тебя на один тариф и одну линейку моделей. Либо сжигаешь дорогие лимиты на банальную проверку почты, либо вообще не можешь подключить дешёвые токены и CLI-агенты, которыми пользуешься каждый день.

**Решение.** Полная свобода в выборе моделей и харнессов. Фоновая разведка работает на паре долларов в DeepSeek (а перед пробуждением LLM отрабатывает скрипт-пречек за 0 токенов). Тяжёлые задачи делегируются в Antigravity, `pi`, `bb`, Codex, Claude Code, OpenCode или Hermes — по выбору для каждого Дота.

### №2: Один «всезнающий» агент быстро превращается в свалку

> «Пишите программы, которые делают одну вещь и делают её хорошо. Пишите программы так, чтобы они работали вместе».
>
> Дуглас Макилрой, философия Unix

**Проблема.** Когда один ассистент держит сразу код, почту, календарь и личные заметки, системный промпт распухает, а права становятся опасными. Coding-агенту незачем читать личные переписки, а фоновому наблюдателю незачем иметь доступ к `git push`.

**Решение.** Разносим роли по маленьким файлам `dots/*.md`. У каждого Дота одна задача, строгий режим (`read-only` или `supervised`) и свой бейдж допуска к памяти. Один процесс, один SQLite — но чёткие границы между ролями.

### №3: Облачный компьютер не обязан принадлежать корпорации

> «Хорошая система позволяет склеивать простые независимые части, а не заставляет арендовать монолит».

**Проблема.** Главный козырь закрытых Dots — «свой компьютер в облаке», на котором крутится браузер и софт. У обычного человека нет корпоративного облака, а у многих нет даже своего VPS — зато есть домашний ПК с Windows/macOS, видеокартой, Photoshop, локальными скриптами или круг друзей/команда, у которых простаивает железо.

**Решение.** Два уровня открытых ресурсов через единый **`PodRouter`** и проверенные принципы децентрализации без блокчейна:
1. **Эфемерные Tool Pods (как лямбда-функции):** тяжёлая программа (браузер, Photoshop через скрипт-мост, Blender, FFmpeg, Whisper) упакована в `pod.yaml` + MCP (через Sablier / `PodSupervisor`). Цикл `COLD → BUSY → WARM` со скользящим TTL держит прогретый под на серию вызовов и гасит в 0 МБ ОЗУ после простоя.
2. **Кооперативный Mesh (`polydots node`):** работает локально, в кругу друзей поверх Tailscale/Headscale + mDNS или в посекундном облаке. Передача файлов идёт по Claim-Check с хэшем SHA-256 (кэш и проверка рецептов), без произвольного shell и с авто-паузой в игровое/рабочее время.
3. **Поэтапный рост децентрализации:** в v0.1 — контентная адресация SHA-256 и zero-config discovery; в v0.2 — capability-токены (UCAN/Biscuit) и взаимные квоты приоритета (Tit-for-Tat); в v0.3+ — федерация Дот-к-Доту и CRDT-синхронизация SQLite (`cr-sqlite`).

### №4: Память агентов тихо врёт

> «Всегда делайте маленькие осознанные шаги. Скорость обратной связи — ваш предел скорости».
>
> Дэвид Томас и Эндрю Хант, *Программист-прагматик*

**Проблема.** Плоский `MEMORY.md` за месяц зарастает противоречиями. Векторный поиск уверенно достаёт дедлайн прошлого вторника, даже когда встречу давно перенесли на понедельник — или выносит личный факт в общий чат. *«Грамм двести, а может триста, а может полкило»* — смешно в сказке, но бесит в реальном помощнике.

**Решение.** Сначала скучная, но доказуемая память. Каждая запись в SQLite хранит: кто сказал (`author`), про кого/что речь (`subject`), область видимости (`scope`), дату актуальности (`valid_from`), чем заменена (`superseded_by`) и прямую ссылку на исходное сообщение (`source_ref`).
- Права доступа режутся **в SQL-запросе до попадания в промпт** (личный Дот может видеть рабочие/групповые факты, обратно в группу личка закрыта физически).
- Основное пополнение памяти идёт в фоне после сессии, а не только по ручному `remember`.
- Короткие реплики вроде «ок, понял» пропускают поиск, а короткие ответы в reply подклеивают родительское сообщение.
- Никакого векторного индекса, пока реальный тест не докажет, что SQL + FTS5 не хватает:

```bash
npm run test:memory
```

Стартовая исполняемая спека уже лежит в [memory.spec.ts](./src/__specs__/memory.spec.ts) (поверх [memoryCore.ts](./src/memory/memoryCore.ts) и [memoryDriver.ts](./src/__specs__/helpers/memoryDriver.ts)).

### №5: Фоновые агенты не должны жить в стенах логов

> «bb подстраивается под то, как ты работаешь, а не наоборот».
>
> [getbb.app](https://getbb.app)

**Проблема.** От 24/7 агентов мало радости, если проверка их работы превращается в чтение десяти вкладок терминала. Когда Дот доделал PR, выгрузил файл или ждёт разрешения на отправку письма, тебе нужно короткое касание по плечу и две кнопки.

**Решение.** Разделяем мозг (Host) и экраны (Surfaces) через открытый WebSocket-протокол из 5 событий (`surface.active`, `user.input`, `approval.resolve`, `pet.presence`, `pet.bubble`). Один и тот же Дот сидит рядом с кодом в `bb`, открывается в Telegram Mini App на iPhone или ходит поверх приложений на Android в лёгком оверлее (`SYSTEM_ALERT_WINDOW`) со сменными скинами. Берёшь телефон в руки — активный персонаж уходит с монитора и появляется там, куда ты сейчас смотришь.

## Четыре открытых разъёма (как экосистему строят сами люди)

PolyDots спроектирован не как монолитный продукт одного автора, а как плата с четырьмя простыми разъёмами — чтобы любой мог добавить свой мост, программу или интерфейс за один вечер:

1. **`Dot Card` (`dots/*.md`)** — роли и готовые сценарии (триаж багов, разбор почты, монтаж/контент, личные дела). Распространяются как обычные Markdown-файлы.
2. **`Tool Pod` (`pod.yaml` + MCP)** — рецепты эфемерного запуска реальных программ и скриптов по требованию (Photoshop, Blender, браузер, парсеры, локальные утилиты).
3. **`Node Daemon` (`polydots node`)** — превращает любой старый ноутбук, домашний ПК или сервер в узел с белым списком разрешённых `Tool Pods`.
4. **`Surface & Skins` (WS-протокол + `skin.json`)** — новые «тела» (Android, Telegram Mini App, `bb`, macOS menubar, Raycast, хоть экранчик на ESP32) и сменные скины-персонажи.

## Архитектура и иерархия системы

Зависимости направлены строго внутрь к ядру. Ядро и память не привязаны ни к одной IDE, модели или телефону.

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ SURFACES (тонкие «Тела» — рисуют скин и шлют инпут по 5 WS-событиям)    │
│  [ Android Overlay APK ]  [ Telegram Mini App ]  [ bb Plugin ]  [ Web ] │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ SurfaceProtocol (WebSocket)
┌───────────────────────────────────▼─────────────────────────────────────┐
│ CORE (polydots-core — 1 процесс Node.js)                                │
│  [ DutyEngine ]   [ PolicyGate / rules.yaml ]   [ PresenceRouter ]      │
│  [ MemoryCore: SQLite + FTS5 + SQL Scope Guard + Provenance ]           │
└──────────┬────────────────────────┬─────────────────────────┬───────────┘
           │ HarnessAdapter         │ PodRouter (MCP)         │ DurableRuntime
┌──────────▼───────────┐ ┌──────────▼───────────┐ ┌───────────▼───────────┐
│ HARNESSES («Мозги»)  │ │ TOOL PODS («Руки»)   │ │ STORAGE & FSM         │
│ • bb CLI / SDK       │ │ • Local scale-to-0   │ │ • pi-durable (v1)     │
│ • ACP agents         │ │ • Friend/Home Node   │ │   (node:sqlite WAL,   │
│ • Hermes / Codex /   │ │   over Tailscale     │ │    Tasks, Sleep,      │
│   Claude / OpenCode  │ │ • Serverless Pods    │ │    Documents, Inbox)  │
└──────────────────────┘ └──────────────────────┘ └───────────────────────┘
```

### Целевая карта пакетов монорепы

| Пакет | Назначение |
|-------|------------|
| **`packages/protocol`** | Общие TS-контракты: `SurfaceProtocol`, `DotCard`, `ToolPodSpec`, `MemoryRecord`, `HarnessAdapter`, `DurableRuntime` |
| **`packages/core`** | Ядро хоста: `DutyEngine`, `MemoryCore`, `PolicyGate`, `PodRouter`, `PresenceRouter` |
| **`packages/runtime-pi-durable`** | Базовый durable-рантайм на `@earendil-works/pi-durable` (`node:sqlite` WAL, таски, таймеры сна, инбокс) |
| **`packages/adapters/bb`** | Адаптер под `bb` IDE (`bb thread spawn`, git worktree, превью браузера) |
| **`packages/adapters/acp-cli`** | Headless-адаптер для ACP-агентов, Hermes, Codex CLI, Claude Code, OpenCode |
| **`packages/node-daemon`** | Агент `polydots node` для запуска эфемерных `Tool Pods` на домашнем ПК или в дружеской сети |
| **`packages/cli`** | Команды `polydots init`, `polydots up`, `polydots node`, `polydots doctor`, `polydots pair` |
| **`surfaces/web-tma`** | Единый React-клиент: Веб-дашборд, Telegram Mini App и панель в `bb` |
| **`surfaces/bb-plugin`** | Тонкий плагин для `bb` IDE |
| **`surfaces/android-overlay`** | Лёгкий Kotlin APK (`SYSTEM_ALERT_WINDOW` + `ForegroundService`) со скинами и бабблами |

## Структура спецификаций и правил разработки

Репозиторий организован по трёхслойной схеме для совместной работы людей и AI-агентов (ссылки строго снизу вверх: `src/__specs__ → ux/ → business/ → 00-global.md`):

- [AGENTS.md](./AGENTS.md) — короткие правила работы, Красная зона и ссылки на эталоны кода.
- [product-spec/00-global.md](./product-spec/00-global.md) — роли, единый глоссарий и сквозные инварианты `G-01`..`G-08`.
- [product-spec/inbox.md](./product-spec/inbox.md) — буфер сырых решений за неделю.
- Доменные контракты в [`product-spec/business/`](./product-spec/business/):
  - [squad-and-duties.md](./product-spec/business/squad-and-duties.md) — отряд Дотов, карточки, `precheck`, триггеры сна
  - [memory.md](./product-spec/business/memory.md) — доказательная память, изоляция `scope`, версионирование
  - [trust-and-approvals.md](./product-spec/business/trust-and-approvals.md) — контур доверия, `allow / ask / deny`, изоляция секретов
  - [harness-delegation.md](./product-spec/business/harness-delegation.md) — делегирование в `bb`, ACP и CLI-агенты
  - [tool-pods-and-mesh.md](./product-spec/business/tool-pods-and-mesh.md) — эфемерные Tool Pods и кооперативный mesh
  - [surfaces-and-teleport.md](./product-spec/business/surfaces-and-teleport.md) — поверхности, скины и телепорт
- Необратимые технические решения в [`adr/`](./adr/):
  - [001-pi-durable-over-temporal.md](./adr/001-pi-durable-over-temporal.md) — `pi-durable` + `node:sqlite` вместо Temporal в v1
  - [002-thin-bridge-and-harness-adapters.md](./adr/002-thin-bridge-and-harness-adapters.md) — Thin Bridge и `HarnessAdapter`
  - [003-sqlite-fts5-before-vectors.md](./adr/003-sqlite-fts5-before-vectors.md) — SQLite + FTS5 и SQL-права до векторных БД
  - [004-thin-surfaces-ws-and-shared-skins.md](./adr/004-thin-surfaces-ws-and-shared-skins.md) — 5-событийный WS-протокол и общие скины
  - [005-android-overlay-without-accessibility.md](./adr/005-android-overlay-without-accessibility.md) — Android Overlay без `AccessibilityService`
  - [006-ephemeral-tool-pods-and-trusted-mesh.md](./adr/006-ephemeral-tool-pods-and-trusted-mesh.md) — эфемерные Tool Pods и доверенный mesh
- [scripts/guard.sh](./scripts/guard.sh) — автоматический забор (Красная зона, потолки строк, границы слоёв, запрещённые хаки и тесты).
- [`src/__specs__/`](./src/__specs__/) — исполняемые Given/When/Then спеки через Driver-хелперы.

## От чего PolyDots осознанно отказывается

- **Не пишет свой LLM-рантайм.** Каталоги моделей, стриминг и авторизация остаются в `pi-durable` и твоих харнессах.
- **Не строит ещё одну IDE.** Правка кода, диффы и терминалы остаются в `bb`, Pi, Codex, Claude Code, OpenCode или Hermes.
- **Не делает тихих мутаций в фоне.** Фоновая разведка физически ограничена read-only инструментами. Всё, что пишет, шлёт, пушит или тратит деньги, проходит через `rules.yaml` (`allow / ask / deny`) и явный аппрув (или `approval-reviewer` в `bb`).
- **Не открывает домашние ПК случайным незнакомцам из интернета.** `polydots node` рассчитан на твои собственные машины и доверенные приватные круги (поверх Tailscale/Headscale) с изоляцией папок и белым списком MCP-тулов — без риска превратить чужой комп в открытую песочницу.
- **Не привязывает пароли к LLM.** Секреты, токены и куки хранятся локально на стороне адаптеров и Tool Pods, не попадая в текст промпта.

## На чьих плечах это стоит

PolyDots — это прежде всего открытые конвенции, клей, рецепты подов, скины и тесты памяти поверх серьёзного открытого софта:

- [`@earendil-works/pi-durable`](https://github.com/earendil-works/pi) — ACID SQLite durable-рантайм, задачи, таймеры сна и документы
- [`bb`](https://getbb.app) и [`provider-pi-durable`](https://github.com/VanDalkvist/bb-plugin-provider-pi-durable) — программируемый мульти-агентный воркспейс и архитектура тонкого моста
- **[Ива](https://github.com/smixs/iva-agent)**, **[Мия](https://github.com/ilkruglov/osinara)** и **[Осинара](https://github.com/nyxandro/osinara)** — боевые уроки по памяти агентов, правам доступа и тестированию
- **MCP**, **ACP**, **Tailscale**, **OpenClaw** и **Hermes** — открытые протоколы и экосистема, без которых это пришлось бы писать с нуля

## Как поучаствовать

Самый простой способ подключиться, вообще не залезая в ядро:

- **Tool Pods (`presets/pods/`)** — напиши `pod.yaml` + MCP-обёртку для полезной программы (FFmpeg, Blender, LibreOffice, Photoshop-мост, парсер) в режиме «запустился → сделал → умер».
- **Карточки Дотов (`presets/dots/`)** — поделись рабочим `.md`-пресетом из своей практики.
- **Скины (`presets/skins/`)** — положи `skin.json` и PNG-спрайты (`idle`, `walk`, `work`, `sleep`, `alert`, `teleport_in`, `teleport_out`); один скин сразу работает на Android, в Telegram и в `bb`.
- **Адаптеры (`packages/adapters/`)** — оберни свой любимый CLI/ACP-агент в 4 метода `HarnessAdapter`.
- **Кейсы для спек (`src/__specs__/`)** — добавь реальный Given/When/Then сценарий, на котором память не имеет права соврать или слить личный контекст.

## Лицензия

MIT
