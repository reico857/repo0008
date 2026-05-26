import { getDb } from '../db/connection';
import { LineageEdge } from '../types';

function mapRowToLineageEdge(row: any): LineageEdge {
  return {
    id: row.id,
    sourceType: row.source_type,
    sourceId: row.source_id,
    targetType: row.target_type,
    targetId: row.target_id,
    edgeType: row.edge_type,
    depth: row.depth,
    createdAt: row.created_at,
  };
}

export class LineageRepository {
  private db = getDb();

  findAll(): LineageEdge[] {
    return this.db.prepare('SELECT * FROM lineage_edge ORDER BY id DESC').all().map(mapRowToLineageEdge);
  }

  findById(id: number): LineageEdge | undefined {
    const row = this.db.prepare('SELECT * FROM lineage_edge WHERE id = ?').get(id);
    return row ? mapRowToLineageEdge(row) : undefined;
  }

  findBySource(sourceType: string, sourceId: number): LineageEdge[] {
    return this.db.prepare('SELECT * FROM lineage_edge WHERE source_type = ? AND source_id = ?').all(sourceType, sourceId).map(mapRowToLineageEdge);
  }

  findByTarget(targetType: string, targetId: number): LineageEdge[] {
    return this.db.prepare('SELECT * FROM lineage_edge WHERE target_type = ? AND target_id = ?').all(targetType, targetId).map(mapRowToLineageEdge);
  }

  findBySourceOrTarget(type: string, id: number): LineageEdge[] {
    return this.db.prepare(
      'SELECT * FROM lineage_edge WHERE (source_type = ? AND source_id = ?) OR (target_type = ? AND target_id = ?)'
    ).all(type, id, type, id).map(mapRowToLineageEdge);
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
