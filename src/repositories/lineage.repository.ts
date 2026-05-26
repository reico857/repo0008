import { BaseRepository } from '../db/base-repository';
import { prepare, runAll, runGet } from '../db/repo-helpers';
import { mapLineageEdge } from '../db/row-mapper';
import { LineageEdge } from '../types';
import { LineageEdgeRow } from '../types/db-rows';

export class LineageRepository extends BaseRepository<LineageEdgeRow, LineageEdge> {
  protected tableName = 'lineage_edge';
  protected mapRow = mapLineageEdge;

  listAll(): LineageEdge[] {
    return this.findAll();
  }

  getById(id: number): LineageEdge | undefined {
    return this.findById(id);
  }

  findBySource(sourceType: string, sourceId: number): LineageEdge[] {
    const rows = runAll<LineageEdgeRow>(
      prepare('SELECT * FROM lineage_edge WHERE source_type = ? AND source_id = ?'),
      sourceType,
      sourceId
    );
    return rows.map(mapLineageEdge);
  }

  findByTarget(targetType: string, targetId: number): LineageEdge[] {
    const rows = runAll<LineageEdgeRow>(
      prepare('SELECT * FROM lineage_edge WHERE target_type = ? AND target_id = ?'),
      targetType,
      targetId
    );
    return rows.map(mapLineageEdge);
  }

  findBySourceOrTarget(type: string, id: number): LineageEdge[] {
    const rows = runAll<LineageEdgeRow>(
      prepare('SELECT * FROM lineage_edge WHERE (source_type = ? AND source_id = ?) OR (target_type = ? AND target_id = ?)'),
      type, id, type, id
    );
    return rows.map(mapLineageEdge);
  }

  create(data: Omit<LineageEdge, 'id' | 'createdAt'>): LineageEdge {
    const result = prepare(
      'INSERT INTO lineage_edge (source_type, source_id, target_type, target_id, edge_type, depth) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(data.sourceType, data.sourceId, data.targetType, data.targetId, data.edgeType, data.depth);
    return this.getById(Number(result.lastInsertRowid))!;
  }

  remove(id: number): boolean {
    return this.deleteById(id);
  }

  deleteBySourceTarget(sourceType: string, sourceId: number, targetType: string, targetId: number): boolean {
    const result = prepare(
      'DELETE FROM lineage_edge WHERE source_type = ? AND source_id = ? AND target_type = ? AND target_id = ?'
    ).run(sourceType, sourceId, targetType, targetId);
    return result.changes > 0;
  }
}