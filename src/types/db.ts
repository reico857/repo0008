export interface MetricDefinitionRecord {
  id: number;
  name: string;
  business_domain: string;
  description: string;
  formula: string;
  owner: string;
  priority: 'core' | 'internal' | 'test';
  created_at: string;
  updated_at: string;
}

export interface MetricVersionRecord {
  id: number;
  metric_id: number;
  version: string;
  formula: string;
  change_log: string;
  created_at: string;
}

export interface DatasetFieldRecord {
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

export interface DashboardReportRecord {
  id: number;
  name: string;
  business_domain: string;
  owner: string;
  priority: 'core' | 'internal' | 'test';
  status: 'active' | 'archived' | 'draft';
  created_at: string;
  updated_at: string;
}

export interface LineageEdgeRecord {
  id: number;
  source_type: 'metric' | 'dataset' | 'report';
  source_id: number;
  target_type: 'metric' | 'dataset' | 'report';
  target_id: number;
  edge_type: 'depends_on' | 'derives_from' | 'contains';
  depth: number;
  created_at: string;
}

export interface ChangeRequestRecord {
  id: number;
  change_type: 'metric_update' | 'field_rename' | 'field_delete' | 'formula_change';
  target_type: 'metric' | 'dataset' | 'report';
  target_id: number;
  description: string;
  requester: string;
  status: 'pending' | 'scanning' | 'reviewing' | 'confirmed' | 'rejected';
  risk_level: 'low' | 'medium' | 'high' | 'critical';
  created_at: string;
  updated_at: string;
}

export interface OwnerConfirmationRecord {
  id: number;
  change_request_id: number;
  owner_type: 'metric' | 'dataset' | 'report';
  owner_id: number;
  owner_name: string;
  confirmed: number;
  confirmed_at: string | null;
  comment: string | null;
  created_at: string;
}

export interface ImpactResultRecord {
  id: number;
  change_request_id: number;
  affected_type: 'metric' | 'dataset' | 'report';
  affected_id: number;
  affected_name: string;
  impact_depth: number;
  impact_path: string;
  risk_score: number;
  created_at: string;
}
