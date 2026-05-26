import { getDb } from '../db/connection';

export abstract class BaseRepository<Row, Domain> {
  protected db = getDb();

  constructor(private readonly mapRow: (row: Row) => Domain) {}

  protected mapOne(row: Row | undefined): Domain | undefined {
    return row ? this.mapRow(row) : undefined;
  }

  protected mapMany(rows: Row[]): Domain[] {
    return rows.map(row => this.mapRow(row));
  }

  protected getOne(sql: string, ...params: unknown[]): Domain | undefined {
    const row = this.db.prepare(sql).get(...params) as Row | undefined;
    return this.mapOne(row);
  }

  protected getMany(sql: string, ...params: unknown[]): Domain[] {
    const rows = this.db.prepare(sql).all(...params) as Row[];
    return this.mapMany(rows);
  }

  protected run(sql: string, ...params: unknown[]): boolean {
    const result = this.db.prepare(sql).run(...params);
    return result.changes > 0;
  }
}
