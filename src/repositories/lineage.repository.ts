import { BaseRepository } from './base.repository';
import { LineageEdge } from '../types';
import { mapToCamelCase } from '../utils/mapper';

export class LineageRepository extends BaseRepository<LineageEdge> {
  protected tableName = 'lineage_edge';

  findBySource(sourceType: string, sourceId: number): LineageEdge[] {
    const rows = this.db.prepare('SELECT * FROM lineage_edge WHERE source_type = ? AND source_id = ?').all(sourceType, sourceId);
    return mapToCamelCase<LineageEdge[]>(rows);
  }

  findByTarget(targetType: string, targetId: number): LineageEdge[] {
    const rows = this.db.prepare('SELECT * FROM lineage_edge WHERE target_type = ? AND target_id = ?').all(targetType, targetId);
    return mapToCamelCase<LineageEdge[]>(rows);
  }

  findBySourceOrTarget(type: string, id: number): LineageEdge[] {
    const rows = this.db.prepare(
      'SELECT * FROM lineage_edge WHERE (source_type = ? AND source_id = ?) OR (target_type = ? AND target_id = ?)'
    ).all(type, id, type, id);
    return mapToCamelCase<LineageEdge[]>(rows);
  }

  create(data: Omit<LineageEdge, 'id' | 'createdAt'>): LineageEdge {
    const stmt = this.db.prepare(
      'INSERT INTO lineage_edge (source_type, source_id, target_type, target_id, edge_type, depth) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const result = stmt.run(data.sourceType, data.sourceId, data.targetType, data.targetId, data.edgeType, data.depth);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  deleteBySourceTarget(sourceType: string, sourceId: number, targetType: string, targetId: number): boolean {
    const result = this.db.prepare(
      'DELETE FROM lineage_edge WHERE source_type = ? AND source_id = ? AND target_type = ? AND target_id = ?'
    ).run(sourceType, sourceId, targetType, targetId);
    return result.changes > 0;
  }
}
