import { BaseRepository } from './base.repository';
import { LineageEdge } from '../types';
import { LineageEdgeRecord } from '../types/db';
import { getDb } from '../db/connection';

export class LineageRepository extends BaseRepository<LineageEdge, LineageEdgeRecord> {
  constructor() {
    super('lineage_edge', {
      id: 'id',
      sourceType: 'source_type',
      sourceId: 'source_id',
      targetType: 'target_type',
      targetId: 'target_id',
      edgeType: 'edge_type',
      depth: 'depth',
      createdAt: 'created_at',
    }, { autoSetUpdatedAt: false });
  }

  findBySource(sourceType: string, sourceId: number): LineageEdge[] {
    return this.findByMultiple({ sourceType, sourceId });
  }

  findByTarget(targetType: string, targetId: number): LineageEdge[] {
    return this.findByMultiple({ targetType, targetId });
  }

  findBySourceOrTarget(type: string, id: number): LineageEdge[] {
    const db = getDb();
    const sql = `
      SELECT * FROM lineage_edge
      WHERE (source_type = ? AND source_id = ?) OR (target_type = ? AND target_id = ?)
      ORDER BY id DESC
    `;
    const records = db.prepare(sql).all(type, id, type, id) as LineageEdgeRecord[];
    return this.mapper.fromRecords(records);
  }

  deleteBySourceTarget(
    sourceType: string,
    sourceId: number,
    targetType: string,
    targetId: number
  ): boolean {
    const db = getDb();
    const sql = `
      DELETE FROM lineage_edge
      WHERE source_type = ? AND source_id = ? AND target_type = ? AND target_id = ?
    `;
    const result = db.prepare(sql).run(sourceType, sourceId, targetType, targetId);
    return result.changes > 0;
  }
}
