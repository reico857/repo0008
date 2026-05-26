import { getDb } from '../db/connection';
import { LineageEdge } from '../types';

type LineageEdgeRow = {
  id: number;
  sourceType: 'metric' | 'dataset' | 'report';
  sourceId: number;
  targetType: 'metric' | 'dataset' | 'report';
  targetId: number;
  edgeType: 'depends_on' | 'derives_from' | 'contains';
  depth: number;
  createdAt: string;
};

const LINEAGE_SELECT = `
  SELECT
    id,
    source_type AS sourceType,
    source_id AS sourceId,
    target_type AS targetType,
    target_id AS targetId,
    edge_type AS edgeType,
    depth,
    created_at AS createdAt
  FROM lineage_edge
`;

export class LineageRepository {
  private db = getDb();

  private mapEdge(row: LineageEdgeRow | undefined): LineageEdge | undefined {
    if (!row) {
      return undefined;
    }

    return row;
  }

  private mapEdges(rows: LineageEdgeRow[]): LineageEdge[] {
    return rows.map(row => this.mapEdge(row)!);
  }

  findAll(): LineageEdge[] {
    const rows = this.db.prepare(`${LINEAGE_SELECT} ORDER BY id DESC`).all() as LineageEdgeRow[];
    return this.mapEdges(rows);
  }

  findById(id: number): LineageEdge | undefined {
    const row = this.db.prepare(`${LINEAGE_SELECT} WHERE id = ?`).get(id) as LineageEdgeRow | undefined;
    return this.mapEdge(row);
  }

  findBySource(sourceType: string, sourceId: number): LineageEdge[] {
    const rows = this.db.prepare(`${LINEAGE_SELECT} WHERE source_type = ? AND source_id = ? ORDER BY id DESC`).all(sourceType, sourceId) as LineageEdgeRow[];
    return this.mapEdges(rows);
  }

  findByTarget(targetType: string, targetId: number): LineageEdge[] {
    const rows = this.db.prepare(`${LINEAGE_SELECT} WHERE target_type = ? AND target_id = ? ORDER BY id DESC`).all(targetType, targetId) as LineageEdgeRow[];
    return this.mapEdges(rows);
  }

  findBySourceOrTarget(type: string, id: number): LineageEdge[] {
    const rows = this.db.prepare(
      `${LINEAGE_SELECT} WHERE (source_type = ? AND source_id = ?) OR (target_type = ? AND target_id = ?) ORDER BY id DESC`
    ).all(type, id, type, id) as LineageEdgeRow[];
    return this.mapEdges(rows);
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
