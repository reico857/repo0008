import { getDb } from '../db/connection';
import { LineageEdge } from '../types';
import { mapRowToEntity } from '../utils/naming';

export class LineageRepository {
  private db = getDb();

  findAll(): LineageEdge[] {
    const rows = this.db.prepare('SELECT * FROM lineage_edge ORDER BY id DESC').all() as any[];
    return rows.map(row => mapRowToEntity<LineageEdge>(row));
  }

  findById(id: number): LineageEdge | undefined {
    const row = this.db.prepare('SELECT * FROM lineage_edge WHERE id = ?').get(id) as any;
    if (!row) return undefined;
    return mapRowToEntity<LineageEdge>(row);
  }

  findBySource(sourceType: string, sourceId: number): LineageEdge[] {
    const rows = this.db.prepare('SELECT * FROM lineage_edge WHERE source_type = ? AND source_id = ?').all(sourceType, sourceId) as any[];
    return rows.map(row => mapRowToEntity<LineageEdge>(row));
  }

  findByTarget(targetType: string, targetId: number): LineageEdge[] {
    const rows = this.db.prepare('SELECT * FROM lineage_edge WHERE target_type = ? AND target_id = ?').all(targetType, targetId) as any[];
    return rows.map(row => mapRowToEntity<LineageEdge>(row));
  }

  findBySourceOrTarget(type: string, id: number): LineageEdge[] {
    const rows = this.db.prepare(
      'SELECT * FROM lineage_edge WHERE (source_type = ? AND source_id = ?) OR (target_type = ? AND target_id = ?)'
    ).all(type, id, type, id) as any[];
    return rows.map(row => mapRowToEntity<LineageEdge>(row));
  }

  create(data: Omit<LineageEdge, 'id' | 'createdAt'>): LineageEdge {
    const stmt = this.db.prepare(
      'INSERT INTO lineage_edge (source_type, source_id, target_type, target_id, edge_type, depth) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const result = stmt.run(data.sourceType, data.sourceId, data.targetType, data.targetId, data.edgeType, data.depth);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  delete(id: number): boolean {
    const result = this.db.prepare('DELETE FROM lineage_edge WHERE id = ?').run(id);
    return result.changes > 0;
  }

  deleteBySourceTarget(sourceType: string, sourceId: number, targetType: string, targetId: number): boolean {
    const result = this.db.prepare(
      'DELETE FROM lineage_edge WHERE source_type = ? AND source_id = ? AND target_type = ? AND target_id = ?'
    ).run(sourceType, sourceId, targetType, targetId);
    return result.changes > 0;
  }
}
