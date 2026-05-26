import { ChangeType, ChangeStatus, DashboardReport, DatasetField, EntityType, ImpactStats, LineageEdgeType, Priority, ReportStatus, RiskLevel } from './index';

export interface MetricDefinitionRow {
  id: number;
  name: string;
  business_domain: string;
  description: string;
  formula: string;
  owner: string;
  priority: Priority;
  created_at: string;
  updated_at: string;
}

export interface MetricVersionRow {
  id: number;
  metric_id: number;
  version: string;
  formula: string;
  change_log: string;
  created_at: string;
}

export interface DatasetFieldRow {
  id: number;
  dataset_name: string;
  field_name: string;
  field_type: string;
  description: string;
  owner: string;
  is_primary_key: number;
  created_at: string;
  updated_at: string;
}

export interface DashboardReportRow {
  id: number;
  name: string;
  business_domain: string;
  owner: string;
  priority: Priority;
  status: ReportStatus;
  created_at: string;
  updated_at: string;
}

export interface LineageEdgeRow {
  id: number;
  source_type: EntityType;
  source_id: number;
  target_type: EntityType;
  target_id: number;
  edge_type: LineageEdgeType;
  depth: number;
  created_at: string;
}

export interface ChangeRequestRow {
  id: number;
  change_type: ChangeType;
  target_type: EntityType;
  target_id: number;
  description: string;
  requester: string;
  status: ChangeStatus;
  risk_level: RiskLevel;
  created_at: string;
  updated_at: string;
}

export interface OwnerConfirmationRow {
  id: number;
  change_request_id: number;
  owner_type: EntityType;
  owner_id: number;
  owner_name: string;
  confirmed: number;
  confirmed_at: string | null;
  comment: string | null;
  created_at: string;
}

export interface ImpactResultRow {
  id: number;
  change_request_id: number;
  affected_type: EntityType;
  affected_id: number;
  affected_name: string;
  impact_depth: number;
  impact_path: string;
  risk_score: number;
  created_at: string;
}

export interface ImpactStatsRow {
  total: number | null;
  metrics: number | null;
  datasets: number | null;
  reports: number | null;
  max_depth: number | null;
}
