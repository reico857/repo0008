import { getDb } from '../db/connection';
import { LineageEdge } from '../types';

const lineageEdgeSelect = `
  id,
  source_type AS sourceType,
  source_id AS sourceId,
  target_type AS targetType,
  target_id AS targetId,
  edge_type AS edgeType,
  depth,
  created_at AS createdAt
`;

export class LineageRepository {
  private db = getDb();

  findAll(): LineageEdge[] {
    return this.db.prepare(`SELECT ${lineageEdgeSelect} FROM lineage_edge ORDER BY id DESC`).all() as LineageEdge[];
  }

  findById(id: number): LineageEdge | undefined {
    return this.db.prepare(`SELECT ${lineageEdgeSelect} FROM lineage_edge WHERE id = ?`).get(id) as LineageEdge | undefined;
  }

  findBySource(sourceType: string, sourceId: number): LineageEdge[] {
    return this.db.prepare(`SELECT ${lineageEdgeSelect} FROM lineage_edge WHERE source_type = ? AND source_id = ?`).all(sourceType, sourceId) as LineageEdge[];
  }

  findByTarget(targetType: string, targetId: number): LineageEdge[] {
    return this.db.prepare(`SELECT ${lineageEdgeSelect} FROM lineage_edge WHERE target_type = ? AND target_id = ?`).all(targetType, targetId) as LineageEdge[];
  }

  findBySourceOrTarget(type: string, id: number): LineageEdge[] {
    return this.db.prepare(
      `SELECT ${lineageEdgeSelect} FROM lineage_edge WHERE (source_type = ? AND source_id = ?) OR (target_type = ? AND target_id = ?)`
    ).all(type, id, type, id) as LineageEdge[];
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
