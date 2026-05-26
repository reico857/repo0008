import { prepare, runAll, runGet } from './repo-helpers';

export abstract class BaseRepository<TRow, TModel> {
  protected abstract tableName: string;
  protected abstract mapRow(row: TRow): TModel;

  protected findAll(): TModel[] {
    const rows = runAll<TRow>(prepare(`SELECT * FROM ${this.tableName} ORDER BY id DESC`));
    return rows.map(row => this.mapRow(row));
  }

  protected findById(id: number): TModel | undefined {
    const row = runGet<TRow>(prepare(`SELECT * FROM ${this.tableName} WHERE id = ?`), id);
    return row ? this.mapRow(row) : undefined;
  }

  protected deleteById(id: number): boolean {
    const result = prepare(`DELETE FROM ${this.tableName} WHERE id = ?`).run(id);
    return result.changes > 0;
  }
}