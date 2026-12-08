import { MemoryCore } from '../../memory/memoryCore.ts';
import type { MemoryRecord, MemoryScope } from '../../memory/memoryCore.ts';

/**
 * Driver-хелпер для исполняемых спек памяти.
 * Скрывает детали SQLite, генерацию ID и сигнатуры методов от бизнес-сценариев.
 */
export class MemoryDriver {
  private readonly core: MemoryCore;
  private seq = 0;

  constructor() {
    this.core = new MemoryCore(':memory:');
  }

  givenPrivateFact(params: {
    subject: string;
    content: string;
    author?: string;
    sourceRef?: string;
  }): MemoryRecord {
    return this.insertFact('private', 'personal', params);
  }

  givenProjectFact(params: {
    projectId: string;
    subject: string;
    content: string;
    author?: string;
    sourceRef?: string;
  }): MemoryRecord {
    return this.insertFact(`project:${params.projectId}`, 'coder', params);
  }

  givenGroupDecision(params: {
    groupId: string;
    subject: string;
    content: string;
    author?: string;
    sourceRef?: string;
  }): MemoryRecord {
    return this.core.addRecord({
      id: this.nextId('rec'),
      dotId: 'chief',
      scope: `group:${params.groupId}`,
      author: params.author ?? 'owner',
      subject: params.subject,
      kind: 'decision',
      content: params.content,
      sourceRef: params.sourceRef ?? `tg:msg:${this.seq}`,
      validFrom: this.nextTimestamp(),
    });
  }

  whenDecisionChanges(params: {
    oldRecordId: string;
    scope: MemoryScope;
    subject: string;
    newContent: string;
    sourceRef: string;
    author?: string;
  }): MemoryRecord {
    return this.core.supersede(params.oldRecordId, {
      id: this.nextId('rec'),
      dotId: 'chief',
      scope: params.scope,
      author: params.author ?? 'owner',
      subject: params.subject,
      kind: 'decision',
      content: params.newContent,
      sourceRef: params.sourceRef,
      validFrom: this.nextTimestamp(),
    });
  }

  whenAskingFromGroup(params: {
    groupId: string;
    dotAllowedScopes: readonly MemoryScope[];
    subject?: string;
  }): MemoryRecord[] {
    return this.core.queryActive({
      channelKind: 'group',
      groupScope: `group:${params.groupId}`,
      dotAllowedScopes: params.dotAllowedScopes,
      subject: params.subject,
    });
  }

  whenAskingFromPrivate(params: {
    dotAllowedScopes: readonly MemoryScope[];
    subject?: string;
  }): MemoryRecord[] {
    return this.core.queryActive({
      channelKind: 'private',
      dotAllowedScopes: params.dotAllowedScopes,
      subject: params.subject,
    });
  }

  dispose(): void {
    this.core.close();
  }

  private insertFact(
    scope: MemoryScope,
    dotId: string,
    params: { subject: string; content: string; author?: string; sourceRef?: string },
  ): MemoryRecord {
    return this.core.addRecord({
      id: this.nextId('rec'),
      dotId,
      scope,
      author: params.author ?? 'owner',
      subject: params.subject,
      kind: 'fact',
      content: params.content,
      sourceRef: params.sourceRef ?? `event:${this.seq}`,
      validFrom: this.nextTimestamp(),
    });
  }

  private nextId(prefix: string): string {
    this.seq += 1;
    return `${prefix}-${this.seq}`;
  }

  private nextTimestamp(): string {
    return new Date(Date.UTC(2026, 11, 8, 10, this.seq, 0)).toISOString();
  }
}
