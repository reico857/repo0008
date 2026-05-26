import {
  MetricDefinition,
  MetricVersion,
  DatasetField,
  DashboardReport,
  LineageEdge,
  ChangeRequest,
  OwnerConfirmation,
  ImpactResult,
} from './index';
import {
  MetricRecord,
  MetricVersionRecord,
  DatasetFieldRecord,
  DashboardReportRecord,
  LineageEdgeRecord,
  ChangeRequestRecord,
  OwnerConfirmationRecord,
  ImpactResultRecord,
} from './record';

export function toMetricDefinition(record: MetricRecord): MetricDefinition {
  return {
    id: record.id,
    name: record.name,
    businessDomain: record.business_domain,
    description: record.description,
    formula: record.formula,
    owner: record.owner,
    priority: record.priority,
    createdAt: record.created_at,
    updatedAt: record.updated_at,
  };
}

export function toMetricVersion(record: MetricVersionRecord): MetricVersion {
  return {
    id: record.id,
    metricId: record.metric_id,
    version: record.version,
    formula: record.formula,
    changeLog: record.change_log,
    createdAt: record.created_at,
  };
}

export function toDatasetField(record: DatasetFieldRecord): DatasetField {
  return {
    id: record.id,
    datasetName: record.dataset_name,
    fieldName: record.field_name,
    fieldType: record.field_type,
    description: record.description,
    owner: record.owner,
    isPrimaryKey: Boolean(record.is_primary_key),
    createdAt: record.created_at,
    updatedAt: record.updated_at,
  };
}

export function toDashboardReport(record: DashboardReportRecord): DashboardReport {
  return {
    id: record.id,
    name: record.name,
    businessDomain: record.business_domain,
    owner: record.owner,
    priority: record.priority,
    status: record.status,
    createdAt: record.created_at,
    updatedAt: record.updated_at,
  };
}

export function toLineageEdge(record: LineageEdgeRecord): LineageEdge {
  return {
    id: record.id,
    sourceType: record.source_type,
    sourceId: record.source_id,
    targetType: record.target_type,
    targetId: record.target_id,
    edgeType: record.edge_type,
    depth: record.depth,
    createdAt: record.created_at,
  };
}

export function toChangeRequest(record: ChangeRequestRecord): ChangeRequest {
  return {
    id: record.id,
    changeType: record.change_type,
    targetType: record.target_type,
    targetId: record.target_id,
    description: record.description,
    requester: record.requester,
    status: record.status,
    riskLevel: record.risk_level,
    createdAt: record.created_at,
    updatedAt: record.updated_at,
  };
}

export function toOwnerConfirmation(record: OwnerConfirmationRecord): OwnerConfirmation {
  return {
    id: record.id,
    changeRequestId: record.change_request_id,
    ownerType: record.owner_type,
    ownerId: record.owner_id,
    ownerName: record.owner_name,
    confirmed: Boolean(record.confirmed),
    confirmedAt: record.confirmed_at,
    comment: record.comment,
    createdAt: record.created_at,
  };
}

export function toImpactResult(record: ImpactResultRecord): ImpactResult {
  return {
    id: record.id,
    changeRequestId: record.change_request_id,
    affectedType: record.affected_type,
    affectedId: record.affected_id,
    affectedName: record.affected_name,
    impactDepth: record.impact_depth,
    impactPath: record.impact_path,
    riskScore: record.risk_score,
    createdAt: record.created_at,
  };
}