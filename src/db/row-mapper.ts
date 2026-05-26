import {
  MetricDefinition,
  MetricVersion,
  DatasetField,
  DashboardReport,
  LineageEdge,
  ChangeRequest,
  OwnerConfirmation,
  ImpactResult,
} from '../types';
import {
  MetricDefinitionRow,
  MetricVersionRow,
  DatasetFieldRow,
  DashboardReportRow,
  LineageEdgeRow,
  ChangeRequestRow,
  OwnerConfirmationRow,
  ImpactResultRow,
} from '../types/db-rows';

export function mapMetricDefinition(row: MetricDefinitionRow): MetricDefinition {
  return {
    id: row.id,
    name: row.name,
    businessDomain: row.business_domain,
    description: row.description,
    formula: row.formula,
    owner: row.owner,
    priority: row.priority as MetricDefinition['priority'],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapMetricVersion(row: MetricVersionRow): MetricVersion {
  return {
    id: row.id,
    metricId: row.metric_id,
    version: row.version,
    formula: row.formula,
    changeLog: row.change_log,
    createdAt: row.created_at,
  };
}

export function mapDatasetField(row: DatasetFieldRow): DatasetField {
  return {
    id: row.id,
    datasetName: row.dataset_name,
    fieldName: row.field_name,
    fieldType: row.field_type,
    description: row.description,
    owner: row.owner,
    isPrimaryKey: row.is_primary_key === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapDashboardReport(row: DashboardReportRow): DashboardReport {
  return {
    id: row.id,
    name: row.name,
    businessDomain: row.business_domain,
    owner: row.owner,
    priority: row.priority as DashboardReport['priority'],
    status: row.status as DashboardReport['status'],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapLineageEdge(row: LineageEdgeRow): LineageEdge {
  return {
    id: row.id,
    sourceType: row.source_type as LineageEdge['sourceType'],
    sourceId: row.source_id,
    targetType: row.target_type as LineageEdge['targetType'],
    targetId: row.target_id,
    edgeType: row.edge_type as LineageEdge['edgeType'],
    depth: row.depth,
    createdAt: row.created_at,
  };
}

export function mapChangeRequest(row: ChangeRequestRow): ChangeRequest {
  return {
    id: row.id,
    changeType: row.change_type as ChangeRequest['changeType'],
    targetType: row.target_type as ChangeRequest['targetType'],
    targetId: row.target_id,
    description: row.description,
    requester: row.requester,
    status: row.status as ChangeRequest['status'],
    riskLevel: row.risk_level as ChangeRequest['riskLevel'],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapOwnerConfirmation(row: OwnerConfirmationRow): OwnerConfirmation {
  return {
    id: row.id,
    changeRequestId: row.change_request_id,
    ownerType: row.owner_type as OwnerConfirmation['ownerType'],
    ownerId: row.owner_id,
    ownerName: row.owner_name,
    confirmed: row.confirmed === 1,
    confirmedAt: row.confirmed_at,
    comment: row.comment,
    createdAt: row.created_at,
  };
}

export function mapImpactResult(row: ImpactResultRow): ImpactResult {
  return {
    id: row.id,
    changeRequestId: row.change_request_id,
    affectedType: row.affected_type as ImpactResult['affectedType'],
    affectedId: row.affected_id,
    affectedName: row.affected_name,
    impactDepth: row.impact_depth,
    impactPath: row.impact_path,
    riskScore: row.risk_score,
    createdAt: row.created_at,
  };
}