export interface MetricDefinitionRow {
  id: number;
  name: string;
  business_domain: string;
  description: string;
  formula: string;
  owner: string;
  priority: string;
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
  priority: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface LineageEdgeRow {
  id: number;
  source_type: string;
  source_id: number;
  target_type: string;
  target_id: number;
  edge_type: string;
  depth: number;
  created_at: string;
}

export interface ChangeRequestRow {
  id: number;
  change_type: string;
  target_type: string;
  target_id: number;
  description: string;
  requester: string;
  status: string;
  risk_level: string;
  created_at: string;
  updated_at: string;
}

export interface OwnerConfirmationRow {
  id: number;
  change_request_id: number;
  owner_type: string;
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
  affected_type: string;
  affected_id: number;
  affected_name: string;
  impact_depth: number;
  impact_path: string;
  risk_score: number;
  created_at: string;
}