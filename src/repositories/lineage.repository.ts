import { getDb } from '../db/connection';
import { LineageEdge } from '../types';
import { LineageEdgeRecord } from '../types/record';
import { Mappers } from './base.repository';

export class LineageRepository {
  private db = getDb();
  private tableName = 'lineage_edge';

  private mapToDomain(record: LineageEdgeRecord): LineageEdge {
    return Mappers.LineageEdge.toDomain(record);
  }

  findAll(): LineageEdge[] {
    const rows = this.db.prepare(`SELECT * FROM ${this.tableName} ORDER BY id DESC`).all() as LineageEdgeRecord[];
    return rows.map(r => this.mapToDomain(r));
  }

  findById(id: number): LineageEdge | undefined {
    const row = this.db.prepare(`SELECT * FROM ${this.tableName} WHERE id = ?`).get(id) as LineageEdgeRecord | undefined;
    return row ? this.mapToDomain(row) : undefined;
  }

  findBySource(sourceType: string, sourceId: number): LineageEdge[] {
    const rows = this.db.prepare(
      `SELECT * FROM ${this.tableName} WHERE source_type = ? AND source_id = ?`
    ).all(sourceType, sourceId) as LineageEdgeRecord[];
    return rows.map(r => this.mapToDomain(r));
  }

  findByTarget(targetType: string, targetId: number): LineageEdge[] {
    const rows = this.db.prepare(
      `SELECT * FROM ${this.tableName} WHERE target_type = ? AND target_id = ?`
    ).all(targetType, targetId) as LineageEdgeRecord[];
    return rows.map(r => this.mapToDomain(r));
  }

  findBySourceOrTarget(type: string, id: number): LineageEdge[] {
    const rows = this.db.prepare(
      `SELECT * FROM ${this.tableName} WHERE (source_type = ? AND source_id = ?) OR (target_type = ? AND target_id = ?)`
    ).all(type, id, type, id) as LineageEdgeRecord[];
    return rows.map(r => this.mapToDomain(r));
  }

  create(data: Omit<LineageEdge, 'id' | 'createdAt'>): LineageEdge {
    const stmt = this.db.prepare(
      `INSERT INTO ${this.tableName} (source_type, source_id, target_type, target_id, edge_type, depth) VALUES (?, ?, ?, ?, ?, ?)`
    );
    const result = stmt.run(data.sourceType, data.sourceId, data.targetType, data.targetId, data.edgeType, data.depth);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  delete(id: number): boolean {
    const result = this.db.prepare(`DELETE FROM ${this.tableName} WHERE id = ?`).run(id);
    return result.changes > 0;
  }

  deleteBySourceTarget(sourceType: string, sourceId: number, targetType: string, targetId: number): boolean {
    const result = this.db.prepare(
      `DELETE FROM ${this.tableName} WHERE source_type = ? AND source_id = ? AND target_type = ? AND target_id = ?`
    ).run(sourceType, sourceId, targetType, targetId);
    return result.changes > 0;
  }
}