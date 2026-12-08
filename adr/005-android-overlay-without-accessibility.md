# ADR-005: Android Overlay без AccessibilityService в v1
Дата: 2026-12-08 · Статус: принят

## Контекст
Для живого персонажа поверх приложений на Android хочется реакции на окна, но агрессивные системные права отпугивают пользователей и блокируются защитой Android.

## Решение
Мобильный оверлей `surfaces/android-overlay` (Kotlin + Compose) использует только `SYSTEM_ALERT_WINDOW` (`FLAG_NOT_FOCUSABLE`), `ForegroundService` для WebSocket, `Share Target` и `Quick Settings Tile`. Перемещение ограничено краями экрана, шторкой и границей клавиатуры.

## Что отбросили
- **`AccessibilityService` для ползания по элементам чужих приложений:** вызывает предупреждения «Ограниченные настройки» и риски приватности.

## Жёсткое правило для агентов
Не запрашивать `AccessibilityService` и не читать дерево UI сторонних приложений в `surfaces/android-overlay`; любые новые права Android требуют отдельного ADR.
