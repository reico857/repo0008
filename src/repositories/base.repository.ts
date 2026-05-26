import { Database } from 'better-sqlite3';
import { getDb } from '../db/connection';

export abstract class BaseRepository<TRecord, TDomain> {
  protected abstract tableName: string;
  protected abstract columnMapping: Record<string, string>;

  protected get db(): Database {
    return getDb();
  }

  protected abstract mapToDomain(record: TRecord): TDomain;

  findAll(orderBy: string = 'id DESC'): TDomain[] {
    const rows = this.db.prepare(`SELECT * FROM ${this.tableName} ORDER BY ${orderBy}`).all() as TRecord[];
    return rows.map(r => this.mapToDomain(r));
  }

  findById(id: number): TDomain | undefined {
    const row = this.db.prepare(`SELECT * FROM ${this.tableName} WHERE id = ?`).get(id) as TRecord | undefined;
    return row ? this.mapToDomain(row) : undefined;
  }

  protected buildUpdateSet(data: Partial<TDomain>): { sets: string[]; values: unknown[] } {
    const sets: string[] = [];
    const values: unknown[] = [];

    for (const [key, value] of Object.entries(data)) {
      const dbColumn = this.columnMapping[key];
      if (dbColumn && value !== undefined) {
        sets.push(`${dbColumn} = ?`);
        values.push(value);
      }
    }

    if (sets.length > 0) {
      sets.push("updated_at = datetime('now')");
    }

    return { sets, values };
  }
}

export class Mappers {
  static MetricDefinition = {
    toDomain: (r: any) => ({
      id: r.id,
      name: r.name,
      businessDomain: r.business_domain,
      description: r.description,
      formula: r.formula,
      owner: r.owner,
      priority: r.priority,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }),
  };

  static MetricVersion = {
    toDomain: (r: any) => ({
      id: r.id,
      metricId: r.metric_id,
      version: r.version,
      formula: r.formula,
      changeLog: r.change_log,
      createdAt: r.created_at,
    }),
  };

  static DatasetField = {
    toDomain: (r: any) => ({
      id: r.id,
      datasetName: r.dataset_name,
      fieldName: r.field_name,
      fieldType: r.field_type,
      description: r.description,
      owner: r.owner,
      isPrimaryKey: Boolean(r.is_primary_key),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }),
  };

  static DashboardReport = {
    toDomain: (r: any) => ({
      id: r.id,
      name: r.name,
      businessDomain: r.business_domain,
      owner: r.owner,
      priority: r.priority,
      status: r.status,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }),
  };

  static LineageEdge = {
    toDomain: (r: any) => ({
      id: r.id,
      sourceType: r.source_type,
      sourceId: r.source_id,
      targetType: r.target_type,
      targetId: r.target_id,
      edgeType: r.edge_type,
      depth: r.depth,
      createdAt: r.created_at,
    }),
  };

  static ChangeRequest = {
    toDomain: (r: any) => ({
      id: r.id,
      changeType: r.change_type,
      targetType: r.target_type,
      targetId: r.target_id,
      description: r.description,
      requester: r.requester,
      status: r.status,
      riskLevel: r.risk_level,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }),
  };

  static OwnerConfirmation = {
    toDomain: (r: any) => ({
      id: r.id,
      changeRequestId: r.change_request_id,
      ownerType: r.owner_type,
      ownerId: r.owner_id,
      ownerName: r.owner_name,
      confirmed: Boolean(r.confirmed),
      confirmedAt: r.confirmed_at,
      comment: r.comment,
      createdAt: r.created_at,
    }),
  };

  static ImpactResult = {
    toDomain: (r: any) => ({
      id: r.id,
      changeRequestId: r.change_request_id,
      affectedType: r.affected_type,
      affectedId: r.affected_id,
      affectedName: r.affected_name,
      impactDepth: r.impact_depth,
      impactPath: r.impact_path,
      riskScore: r.risk_score,
      createdAt: r.created_at,
    }),
  };
}