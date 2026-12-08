import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { MemoryDriver } from './helpers/memoryDriver.ts';

describe('MemoryCore — изоляция и версионирование', () => {
  let driver: MemoryDriver;

  beforeEach(() => {
    driver = new MemoryDriver();
  });

  afterEach(() => {
    driver.dispose();
  });

  it('[MEM-01][G-02] групповой контекст физически не видит личные факты даже при широком допуске Дота', () => {
    // Given: в памяти есть личный факт и групповое решение по одному субъекту
    driver.givenPrivateFact({
      subject: 'release',
      content: 'Личный пароль от тестового стенда: secret-123',
      sourceRef: 'dm:msg:10',
    });
    driver.givenGroupDecision({
      groupId: 'team',
      subject: 'release',
      content: 'Релизную ветку замораживаем в 18:00',
      sourceRef: 'tg:team:42',
    });

    // When: запрос идёт из группового чата через Дота, у которого в профиле есть доступ и к private
    const hits = driver.whenAskingFromGroup({
      groupId: 'team',
      dotAllowedScopes: ['private', 'project:app', 'group:team'],
      subject: 'release',
    });

    // Then: возвращается только групповая запись, личный факт физически отфильтрован
    assert.equal(hits.length, 1);
    assert.equal(hits[0]?.scope, 'group:team');
    assert.equal(hits[0]?.content, 'Релизную ветку замораживаем в 18:00');
  });

  it('[MEM-01][G-02] рабочий Дот без допуска private не видит личные факты в личном запросе', () => {
    // Given: сохранены личная заметка и факт рабочего проекта
    driver.givenPrivateFact({
      subject: 'schedule',
      content: 'Запись к врачу в четверг в 15:00',
    });
    driver.givenProjectFact({
      projectId: 'polydots',
      subject: 'schedule',
      content: 'Демо-релиз в пятницу утром',
    });

    // When: рабочий Дот запрашивает память с допуском только к project:polydots
    const hits = driver.whenAskingFromPrivate({
      dotAllowedScopes: ['project:polydots'],
      subject: 'schedule',
    });

    // Then: виден только проектный факт
    assert.equal(hits.length, 1);
    assert.equal(hits[0]?.scope, 'project:polydots');
  });

  it('[MEM-03][G-06] смена решения скрывает устаревшую версию и возвращает новую со ссылкой на первоисточник', () => {
    // Given: зафиксирован первоначальный дедлайн
    const oldDecision = driver.givenGroupDecision({
      groupId: 'team',
      subject: 'release-date',
      content: 'Дедлайн релиза: вторник',
      sourceRef: 'tg:team:100',
    });

    // When: владелец переносит дедлайн на понедельник
    const updatedDecision = driver.whenDecisionChanges({
      oldRecordId: oldDecision.id,
      scope: 'group:team',
      subject: 'release-date',
      newContent: 'Дедлайн релиза перенесён на понедельник',
      sourceRef: 'tg:team:118',
    });

    const hits = driver.whenAskingFromGroup({
      groupId: 'team',
      dotAllowedScopes: ['group:team'],
      subject: 'release-date',
    });

    // Then: выдаётся только актуальное решение и сохранён указатель на исходное сообщение
    assert.equal(hits.length, 1);
    assert.equal(hits[0]?.id, updatedDecision.id);
    assert.equal(hits[0]?.content, 'Дедлайн релиза перенесён на понедельник');
    assert.equal(hits[0]?.sourceRef, 'tg:team:118');
  });
});
