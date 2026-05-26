import { BaseRepository } from './base.repository';
import { EntityType, LineageEdge } from '../types';
import { LineageEdgeRow } from '../types/database';
import { LINEAGE_EDGE_COLUMNS, mapLineageEdgeRow } from './mappers';

export class LineageRepository extends BaseRepository<LineageEdgeRow, LineageEdge> {
  constructor() {
    super(mapLineageEdgeRow);
  }

  findAll(): LineageEdge[] {
    return this.getMany(`SELECT ${LINEAGE_EDGE_COLUMNS} FROM lineage_edge ORDER BY id DESC`);
  }

  findById(id: number): LineageEdge | undefined {
    return this.getOne(`SELECT ${LINEAGE_EDGE_COLUMNS} FROM lineage_edge WHERE id = ?`, id);
  }

  findBySource(sourceType: EntityType, sourceId: number): LineageEdge[] {
    return this.getMany(
      `SELECT ${LINEAGE_EDGE_COLUMNS} FROM lineage_edge WHERE source_type = ? AND source_id = ? ORDER BY id DESC`,
      sourceType,
      sourceId,
    );
  }

  findByTarget(targetType: EntityType, targetId: number): LineageEdge[] {
    return this.getMany(
      `SELECT ${LINEAGE_EDGE_COLUMNS} FROM lineage_edge WHERE target_type = ? AND target_id = ? ORDER BY id DESC`,
      targetType,
      targetId,
    );
  }

  findBySourceOrTarget(type: EntityType, id: number): LineageEdge[] {
    return this.getMany(
      `SELECT ${LINEAGE_EDGE_COLUMNS} FROM lineage_edge WHERE (source_type = ? AND source_id = ?) OR (target_type = ? AND target_id = ?) ORDER BY id DESC`,
      type,
      id,
      type,
      id,
    );
  }

  create(data: Omit<LineageEdge, 'id' | 'createdAt'>): LineageEdge {
    const stmt = this.db.prepare(
      'INSERT INTO lineage_edge (source_type, source_id, target_type, target_id, edge_type, depth) VALUES (?, ?, ?, ?, ?, ?)',
    );
    const result = stmt.run(data.sourceType, data.sourceId, data.targetType, data.targetId, data.edgeType, data.depth);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  delete(id: number): boolean {
    return this.run('DELETE FROM lineage_edge WHERE id = ?', id);
  }

  deleteBySourceTarget(sourceType: EntityType, sourceId: number, targetType: EntityType, targetId: number): boolean {
    return this.run(
      'DELETE FROM lineage_edge WHERE source_type = ? AND source_id = ? AND target_type = ? AND target_id = ?',
      sourceType,
      sourceId,
      targetType,
      targetId,
    );
  }
}
