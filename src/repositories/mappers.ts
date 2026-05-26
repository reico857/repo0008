import {
  ChangeRequest,
  DashboardReport,
  DatasetField,
  ImpactResult,
  ImpactStats,
  LineageEdge,
  MetricDefinition,
  MetricVersion,
  OwnerConfirmation,
} from '../types';
import {
  ChangeRequestRow,
  DashboardReportRow,
  DatasetFieldRow,
  ImpactResultRow,
  ImpactStatsRow,
  LineageEdgeRow,
  MetricDefinitionRow,
  MetricVersionRow,
  OwnerConfirmationRow,
} from '../types/database';

export const METRIC_DEFINITION_COLUMNS = [
  'id',
  'name',
  'business_domain',
  'description',
  'formula',
  'owner',
  'priority',
  'created_at',
  'updated_at',
].join(', ');

export const METRIC_VERSION_COLUMNS = [
  'id',
  'metric_id',
  'version',
  'formula',
  'change_log',
  'created_at',
].join(', ');

export const DATASET_FIELD_COLUMNS = [
  'id',
  'dataset_name',
  'field_name',
  'field_type',
  'description',
  'owner',
  'is_primary_key',
  'created_at',
  'updated_at',
].join(', ');

export const DASHBOARD_REPORT_COLUMNS = [
  'id',
  'name',
  'business_domain',
  'owner',
  'priority',
  'status',
  'created_at',
  'updated_at',
].join(', ');

export const LINEAGE_EDGE_COLUMNS = [
  'id',
  'source_type',
  'source_id',
  'target_type',
  'target_id',
  'edge_type',
  'depth',
  'created_at',
].join(', ');

export const CHANGE_REQUEST_COLUMNS = [
  'id',
  'change_type',
  'target_type',
  'target_id',
  'description',
  'requester',
  'status',
  'risk_level',
  'created_at',
  'updated_at',
].join(', ');

export const OWNER_CONFIRMATION_COLUMNS = [
  'id',
  'change_request_id',
  'owner_type',
  'owner_id',
  'owner_name',
  'confirmed',
  'confirmed_at',
  'comment',
  'created_at',
].join(', ');

export const IMPACT_RESULT_COLUMNS = [
  'id',
  'change_request_id',
  'affected_type',
  'affected_id',
  'affected_name',
  'impact_depth',
  'impact_path',
  'risk_score',
  'created_at',
].join(', ');

export function mapMetricDefinitionRow(row: MetricDefinitionRow): MetricDefinition {
  return {
    id: row.id,
    name: row.name,
    businessDomain: row.business_domain,
    description: row.description,
    formula: row.formula,
    owner: row.owner,
    priority: row.priority,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapMetricVersionRow(row: MetricVersionRow): MetricVersion {
  return {
    id: row.id,
    metricId: row.metric_id,
    version: row.version,
    formula: row.formula,
    changeLog: row.change_log,
    createdAt: row.created_at,
  };
}

export function mapDatasetFieldRow(row: DatasetFieldRow): DatasetField {
  return {
    id: row.id,
    datasetName: row.dataset_name,
    fieldName: row.field_name,
    fieldType: row.field_type,
    description: row.description,
    owner: row.owner,
    isPrimaryKey: Boolean(row.is_primary_key),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapDashboardReportRow(row: DashboardReportRow): DashboardReport {
  return {
    id: row.id,
    name: row.name,
    businessDomain: row.business_domain,
    owner: row.owner,
    priority: row.priority,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapLineageEdgeRow(row: LineageEdgeRow): LineageEdge {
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

export function mapChangeRequestRow(row: ChangeRequestRow): ChangeRequest {
  return {
    id: row.id,
    changeType: row.change_type,
    targetType: row.target_type,
    targetId: row.target_id,
    description: row.description,
    requester: row.requester,
    status: row.status,
    riskLevel: row.risk_level,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapOwnerConfirmationRow(row: OwnerConfirmationRow): OwnerConfirmation {
  return {
    id: row.id,
    changeRequestId: row.change_request_id,
    ownerType: row.owner_type,
    ownerId: row.owner_id,
    ownerName: row.owner_name,
    confirmed: Boolean(row.confirmed),
    confirmedAt: row.confirmed_at,
    comment: row.comment,
    createdAt: row.created_at,
  };
}

export function mapImpactResultRow(row: ImpactResultRow): ImpactResult {
  return {
    id: row.id,
    changeRequestId: row.change_request_id,
    affectedType: row.affected_type,
    affectedId: row.affected_id,
    affectedName: row.affected_name,
    impactDepth: row.impact_depth,
    impactPath: row.impact_path,
    riskScore: row.risk_score,
    createdAt: row.created_at,
  };
}

export function mapImpactStatsRow(row: ImpactStatsRow | undefined): ImpactStats {
  return {
    total: row?.total ?? 0,
    metrics: row?.metrics ?? 0,
    datasets: row?.datasets ?? 0,
    reports: row?.reports ?? 0,
    maxDepth: row?.max_depth ?? 0,
  };
}
