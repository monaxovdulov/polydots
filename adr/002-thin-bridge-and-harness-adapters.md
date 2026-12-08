# ADR-002: Thin Bridge и внешние харнессы через HarnessAdapter
Дата: 2026-12-08 · Статус: принят

## Контекст
PolyDots должен работать как внутри `bb` IDE, так и в headless-режиме поверх Hermes, Codex CLI, Claude Code, OpenCode и ACP-агентов без дублирования их движков.

## Решение
Вся оркестрация идёт через 4-методный контракт `HarnessAdapter` (`id`, `capabilities`, `spawn`, `wait`, `cancel`) с двумя базовыми реализациями: `packages/adapters/bb` и `packages/adapters/acp-cli`. Готовый `provider-pi-durable` остаётся тонким мостом без доменной логики PolyDots.

## Что отбросили
- **Свой LLM-SDK / IDE и форк `provider-pi-durable`:** приводит к дублированию и отрезает комьюнити других харнессов.

## Жёсткое правило для агентов
Запрещено писать собственный LLM-клиент, движок git worktree или вносить бизнес-логику PolyDots в код провайдера `provider-pi-durable`; все вызовы исполнителей идут только через `HarnessAdapter`.
