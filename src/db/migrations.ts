import { Database } from 'better-sqlite3';

export function runMigrations(db: Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS metric_definition (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      business_domain TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      formula TEXT NOT NULL DEFAULT '',
      owner TEXT NOT NULL,
      priority TEXT NOT NULL CHECK(priority IN ('core','internal','test')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS metric_version (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      metric_id INTEGER NOT NULL,
      version TEXT NOT NULL,
      formula TEXT NOT NULL DEFAULT '',
      change_log TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (metric_id) REFERENCES metric_definition(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS dataset_field (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      dataset_name TEXT NOT NULL,
      field_name TEXT NOT NULL,
      field_type TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      owner TEXT NOT NULL,
      is_primary_key INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS dashboard_report (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      business_domain TEXT NOT NULL,
      owner TEXT NOT NULL,
      priority TEXT NOT NULL CHECK(priority IN ('core','internal','test')),
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','archived','draft')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS lineage_edge (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source_type TEXT NOT NULL CHECK(source_type IN ('metric','dataset','report')),
      source_id INTEGER NOT NULL,
      target_type TEXT NOT NULL CHECK(target_type IN ('metric','dataset','report')),
      target_id INTEGER NOT NULL,
      edge_type TEXT NOT NULL CHECK(edge_type IN ('depends_on','derives_from','contains')),
      depth INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(source_type, source_id, target_type, target_id, edge_type)
    );

    CREATE TABLE IF NOT EXISTS change_request (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      change_type TEXT NOT NULL CHECK(change_type IN ('metric_update','field_rename','field_delete','formula_change')),
      target_type TEXT NOT NULL CHECK(target_type IN ('metric','dataset','report')),
      target_id INTEGER NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      requester TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','scanning','reviewing','confirmed','rejected')),
      risk_level TEXT NOT NULL DEFAULT 'medium' CHECK(risk_level IN ('low','medium','high','critical')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS owner_confirmation (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      change_request_id INTEGER NOT NULL,
      owner_type TEXT NOT NULL CHECK(owner_type IN ('metric','dataset','report')),
      owner_id INTEGER NOT NULL,
      owner_name TEXT NOT NULL,
      confirmed INTEGER NOT NULL DEFAULT 0,
      confirmed_at TEXT,
      comment TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (change_request_id) REFERENCES change_request(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS impact_result (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      change_request_id INTEGER NOT NULL,
      affected_type TEXT NOT NULL CHECK(affected_type IN ('metric','dataset','report')),
      affected_id INTEGER NOT NULL,
      affected_name TEXT NOT NULL,
      impact_depth INTEGER NOT NULL DEFAULT 1,
      impact_path TEXT NOT NULL DEFAULT '',
      risk_score REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (change_request_id) REFERENCES change_request(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_lineage_source ON lineage_edge(source_type, source_id);
    CREATE INDEX IF NOT EXISTS idx_lineage_target ON lineage_edge(target_type, target_id);
    CREATE INDEX IF NOT EXISTS idx_change_target ON change_request(target_type, target_id);
    CREATE INDEX IF NOT EXISTS idx_impact_change ON impact_result(change_request_id);
    CREATE INDEX IF NOT EXISTS idx_confirmation_change ON owner_confirmation(change_request_id);
  `);
}
