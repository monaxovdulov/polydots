import { DatabaseSync } from 'node:sqlite';

export type MemoryScope = 'private' | `project:${string}` | `group:${string}`;
export type MemoryKind = 'fact' | 'preference' | 'decision';
export type MemoryStatus = 'unconfirmed' | 'active' | 'superseded';
export type ChannelKind = 'private' | 'group';

export interface MemoryRecord {
  id: string;
  dotId: string;
  scope: MemoryScope;
  author: string;
  subject: string;
  kind: MemoryKind;
  content: string;
  status: MemoryStatus;
  sourceRef: string;
  validFrom: string;
  supersededBy: string | null;
}

export interface RecordInput {
  id: string;
  dotId: string;
  scope: MemoryScope;
  author: string;
  subject: string;
  kind: MemoryKind;
  content: string;
  status?: MemoryStatus;
  sourceRef: string;
  validFrom: string;
}

export interface QueryInput {
  channelKind: ChannelKind;
  groupScope?: `group:${string}`;
  dotAllowedScopes: readonly MemoryScope[];
  subject?: string;
}

interface MemoryRow {
  id: string;
  dot_id: string;
  scope: MemoryScope;
  author: string;
  subject: string;
  kind: MemoryKind;
  content: string;
  status: MemoryStatus;
  source_ref: string;
  valid_from: string;
  superseded_by: string | null;
}

function mapRow(row: MemoryRow): MemoryRecord {
  return {
    id: row.id,
    dotId: row.dot_id,
    scope: row.scope,
    author: row.author,
    subject: row.subject,
    kind: row.kind,
    content: row.content,
    status: row.status,
    sourceRef: row.source_ref,
    validFrom: row.valid_from,
    supersededBy: row.superseded_by,
  };
}

/**
 * Локальное хранилище памяти PolyDots поверх встроенного node:sqlite.
 * Изоляция областей видимости (scope) проверяется в SQL до выдачи данных в контекст.
 */
export class MemoryCore {
  private readonly db: DatabaseSync;

  constructor(dbPath = ':memory:') {
    this.db = new DatabaseSync(dbPath);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS memory_records (
        id TEXT PRIMARY KEY,
        dot_id TEXT NOT NULL,
        scope TEXT NOT NULL,
        author TEXT NOT NULL,
        subject TEXT NOT NULL,
        kind TEXT NOT NULL,
        content TEXT NOT NULL,
        status TEXT NOT NULL,
        source_ref TEXT NOT NULL,
        valid_from TEXT NOT NULL,
        superseded_by TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_memory_scope_status
        ON memory_records (scope, status);
      CREATE INDEX IF NOT EXISTS idx_memory_subject
        ON memory_records (subject);
    `);
  }

  /** Добавляет подтверждённую или черновую запись с обязательной ссылкой на первоисточник. */
  addRecord(input: RecordInput): MemoryRecord {
    if (!input.sourceRef.trim()) {
      throw new Error('MemoryRecord requires a non-empty sourceRef');
    }

    const status: MemoryStatus = input.status ?? 'active';
    const stmt = this.db.prepare(`
      INSERT INTO memory_records (
        id, dot_id, scope, author, subject, kind, content, status, source_ref, valid_from, superseded_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)
    `);
    stmt.run(
      input.id,
      input.dotId,
      input.scope,
      input.author,
      input.subject,
      input.kind,
      input.content,
      status,
      input.sourceRef,
      input.validFrom,
    );

    return {
      id: input.id,
      dotId: input.dotId,
      scope: input.scope,
      author: input.author,
      subject: input.subject,
      kind: input.kind,
      content: input.content,
      status,
      sourceRef: input.sourceRef,
      validFrom: input.validFrom,
      supersededBy: null,
    };
  }

  /** Заменяет устаревшее решение новым в одной транзакции без потери истории. */
  supersede(oldId: string, nextInput: RecordInput): MemoryRecord {
    this.db.exec('BEGIN');
    try {
      const created = this.addRecord({ ...nextInput, status: 'active' });
      const updateStmt = this.db.prepare(`
        UPDATE memory_records
        SET status = 'superseded', superseded_by = ?
        WHERE id = ?
      `);
      const info = updateStmt.run(created.id, oldId);
      if (info.changes === 0) {
        throw new Error(`Cannot supersede missing memory record: ${oldId}`);
      }
      this.db.exec('COMMIT');
      return created;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  /** Возвращает активные записи строго в рамках разрешённых для канала и Дота scope. */
  queryActive(input: QueryInput): MemoryRecord[] {
    const allowedScopes = this.resolveAllowedScopes(input);
    if (allowedScopes.length === 0) {
      return [];
    }

    const placeholders = allowedScopes.map(() => '?').join(', ');
    const params: string[] = [...allowedScopes];
    let sql = `
      SELECT id, dot_id, scope, author, subject, kind, content, status, source_ref, valid_from, superseded_by
      FROM memory_records
      WHERE status = 'active' AND scope IN (${placeholders})
    `;

    if (input.subject) {
      sql += ' AND subject = ?';
      params.push(input.subject);
    }
    sql += ' ORDER BY valid_from ASC, rowid ASC';

    const stmt = this.db.prepare(sql);
    const rows = stmt.all(...params) as unknown as MemoryRow[];
    return rows.map(mapRow);
  }

  /** Закрывает соединение с локальной базой SQLite. */
  close(): void {
    this.db.close();
  }

  private resolveAllowedScopes(input: QueryInput): MemoryScope[] {
    if (input.channelKind === 'group') {
      if (!input.groupScope) {
        return [];
      }
      return input.dotAllowedScopes.includes(input.groupScope)
        ? [input.groupScope]
        : [];
    }
    return [...new Set(input.dotAllowedScopes)];
  }
}
