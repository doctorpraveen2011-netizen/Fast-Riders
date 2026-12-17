-- ==============================================================================
-- MIGRATION 002: ENTERPRISE DIGITAL TWIN, AI SOC (15% RISK), CLOUD & DEVSECOPS
-- Distributive Covering & DisruptionIQ v4.0
-- ==============================================================================

-- 1. Digital Twin Infrastructure & Fleet Assets
CREATE TABLE IF NOT EXISTS digital_twin_assets (
    id VARCHAR(64) PRIMARY KEY,
    asset_code VARCHAR(32) UNIQUE NOT NULL,
    name VARCHAR(128) NOT NULL,
    asset_type VARCHAR(48) NOT NULL, -- 'MAIN_HUB', 'REGIONAL_HUB', 'WAREHOUSE', 'COLD_STORAGE', 'LOADING_BAY', 'SORTING_CENTER', 'CROSS_DOCK', 'FLEET_PARKING', 'HIGHWAY_GATEWAY', 'VEHICLE'
    zone VARCHAR(64),
    status VARCHAR(32) DEFAULT 'OPERATIONAL', -- 'OPERATIONAL', 'CONGESTED', 'ALERT', 'DISRUPTED'
    pos_x DOUBLE PRECISION DEFAULT 0,
    pos_y DOUBLE PRECISION DEFAULT 0,
    pos_z DOUBLE PRECISION DEFAULT 0,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    capacity_pct DOUBLE PRECISION DEFAULT 0,
    temperature_c DOUBLE PRECISION,
    metadata JSONB DEFAULT '{}'::jsonb,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Real-Time Fleet Telemetry (Digital Twin Stream)
CREATE TABLE IF NOT EXISTS fleet_telemetry (
    id SERIAL PRIMARY KEY,
    vehicle_id VARCHAR(32) NOT NULL,
    shipment_id VARCHAR(32),
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    speed_kmh DOUBLE PRECISION DEFAULT 0,
    heading_deg DOUBLE PRECISION DEFAULT 0,
    fuel_pct DOUBLE PRECISION DEFAULT 100,
    engine_condition VARCHAR(32) DEFAULT 'NOMINAL',
    cargo_temperature_c DOUBLE PRECISION,
    driver_name VARCHAR(128),
    current_route VARCHAR(128),
    estimated_arrival TIMESTAMP WITH TIME ZONE,
    is_simulated BOOLEAN DEFAULT FALSE,
    recorded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_fleet_telemetry_vehicle ON fleet_telemetry(vehicle_id, recorded_at DESC);

-- 3. Logistics Incidents (Live Operations Feed)
CREATE TABLE IF NOT EXISTS logistics_incidents (
    id VARCHAR(64) PRIMARY KEY,
    asset_id VARCHAR(64) NOT NULL,
    shipment_id VARCHAR(32),
    incident_type VARCHAR(64) NOT NULL, -- 'HEAVY_RAINFALL', 'FLOODED_HIGHWAY', 'ROUTE_DEVIATION', 'TEMPERATURE_EXCURSION', 'WAREHOUSE_CONGESTION', 'VEHICLE_BREAKDOWN', 'DRIVER_FATIGUE', 'DELIVERY_DISRUPTION'
    title VARCHAR(256) NOT NULL,
    severity VARCHAR(16) NOT NULL, -- 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'
    status VARCHAR(32) DEFAULT 'ACTIVE', -- 'ACTIVE', 'SIMULATING_RECOVERY', 'MITIGATED', 'RESOLVED'
    recommended_action TEXT,
    ml_confidence DOUBLE PRECISION,
    ml_model VARCHAR(64),
    is_simulated BOOLEAN DEFAULT FALSE,
    occurred_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Digital Twin Simulation Runs
CREATE TABLE IF NOT EXISTS simulation_runs (
    id VARCHAR(64) PRIMARY KEY,
    scenario_type VARCHAR(64) NOT NULL,
    corridor VARCHAR(128) NOT NULL,
    horizon_hours INTEGER DEFAULT 6,
    affected_vehicles INTEGER DEFAULT 0,
    affected_shipments INTEGER DEFAULT 0,
    estimated_delay_mins INTEGER DEFAULT 0,
    estimated_cost_impact_inr DOUBLE PRECISION DEFAULT 0,
    dbscan_risk_zone VARCHAR(128),
    model_explanations JSONB DEFAULT '[]'::jsonb,
    initiated_by VARCHAR(64),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Recovery Recommendations (Human-in-the-Loop Authorization)
CREATE TABLE IF NOT EXISTS recovery_recommendations (
    id VARCHAR(64) PRIMARY KEY,
    incident_id VARCHAR(64) REFERENCES logistics_incidents(id) ON DELETE CASCADE,
    strategy_name VARCHAR(128) NOT NULL,
    alternative_route TEXT,
    revised_eta_mins INTEGER,
    additional_cost_inr DOUBLE PRECISION DEFAULT 0,
    delay_avoided_mins INTEGER DEFAULT 0,
    cost_saved_inr DOUBLE PRECISION DEFAULT 0,
    status VARCHAR(32) DEFAULT 'PENDING_APPROVAL', -- 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'EXECUTED'
    approved_by VARCHAR(64),
    approved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. SOC Security Events
CREATE TABLE IF NOT EXISTS security_events (
    id VARCHAR(64) PRIMARY KEY,
    event_type VARCHAR(64) NOT NULL, -- 'AUTH_FAILURE', 'API_SPIKE', 'SQLI_PROBE', 'XSS_PROBE', 'BULK_EXPORT', 'PRIVILEGE_ESCALATION', 'FILE_MODIFICATION', 'CLOUD_IAM_CHANGE'
    source_ip VARCHAR(64),
    actor_user_id VARCHAR(64),
    affected_asset VARCHAR(128) NOT NULL,
    severity VARCHAR(16) NOT NULL, -- 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'
    risk_contribution DOUBLE PRECISION DEFAULT 0,
    isolation_forest_score DOUBLE PRECISION DEFAULT 0,
    xgboost_threat_class VARCHAR(64),
    explanation TEXT,
    is_demonstration BOOLEAN DEFAULT FALSE,
    occurred_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_security_events_time ON security_events(occurred_at DESC);

-- 7. SOC 15% Early-Warning Alerts
CREATE TABLE IF NOT EXISTS security_alerts (
    id VARCHAR(64) PRIMARY KEY,
    event_id VARCHAR(64) REFERENCES security_events(id) ON DELETE SET NULL,
    risk_score DOUBLE PRECISION NOT NULL, -- 0 to 100
    risk_tier VARCHAR(32) NOT NULL, -- 'NORMAL', 'EARLY_WARNING', 'ELEVATED_RISK', 'HIGH_RISK', 'CRITICAL'
    title VARCHAR(256) NOT NULL,
    affected_asset VARCHAR(128) NOT NULL,
    affected_account VARCHAR(64),
    explainable_factors JSONB NOT NULL,
    status VARCHAR(32) DEFAULT 'OPEN', -- 'OPEN', 'INVESTIGATING', 'CONTAINED', 'RESOLVED'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 8. Sensitive Data Discovery & DLP Assets
CREATE TABLE IF NOT EXISTS sensitive_data_assets (
    id VARCHAR(64) PRIMARY KEY,
    asset_name VARCHAR(128) NOT NULL,
    category VARCHAR(64) NOT NULL, -- 'PII', 'CUSTOMER_INFO', 'DRIVER_PII', 'PHONE', 'EMAIL', 'BANK_ACCOUNT', 'SHIPMENT_CONFIDENTIAL', 'CREDENTIALS', 'API_KEYS', 'INTERNAL_DOCS'
    classification VARCHAR(24) NOT NULL, -- 'PUBLIC', 'INTERNAL', 'CONFIDENTIAL', 'RESTRICTED'
    record_count INTEGER DEFAULT 0,
    is_masked BOOLEAN DEFAULT TRUE,
    is_encrypted BOOLEAN DEFAULT TRUE,
    encryption_standard VARCHAR(32) DEFAULT 'AES-256-GCM',
    blocked_export_attempts INTEGER DEFAULT 0,
    last_scanned_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 9. Access Audit Logs (Immutable Trail)
CREATE TABLE IF NOT EXISTS access_audit_logs (
    id VARCHAR(64) PRIMARY KEY,
    actor_id VARCHAR(64) NOT NULL,
    actor_role VARCHAR(32) NOT NULL,
    action VARCHAR(128) NOT NULL,
    resource VARCHAR(128) NOT NULL,
    decision VARCHAR(16) NOT NULL, -- 'ALLOW', 'DENY', 'CHALLENGE'
    ip_address VARCHAR(64),
    metadata JSONB DEFAULT '{}'::jsonb,
    logged_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 10. DevSecOps Vulnerability Findings
CREATE TABLE IF NOT EXISTS vulnerability_findings (
    id VARCHAR(64) PRIMARY KEY,
    scanner VARCHAR(32) NOT NULL, -- 'TRIVY', 'BANDIT', 'SEMGREP', 'OWASP_DC'
    package_or_file VARCHAR(256) NOT NULL,
    cve_or_rule VARCHAR(64) NOT NULL,
    severity VARCHAR(16) NOT NULL, -- 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'
    status VARCHAR(24) DEFAULT 'OPEN', -- 'OPEN', 'MITIGATED', 'ACCEPTED'
    remediation TEXT,
    detected_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 11. Cloud Infrastructure Metrics (AWS & ML Services)
CREATE TABLE IF NOT EXISTS cloud_metrics (
    id SERIAL PRIMARY KEY,
    provider VARCHAR(32) DEFAULT 'AWS',
    region VARCHAR(32) DEFAULT 'ap-south-1',
    cpu_pct DOUBLE PRECISION NOT NULL,
    memory_pct DOUBLE PRECISION NOT NULL,
    storage_pct DOUBLE PRECISION NOT NULL,
    network_mbps DOUBLE PRECISION NOT NULL,
    api_latency_ms DOUBLE PRECISION NOT NULL,
    db_latency_ms DOUBLE PRECISION NOT NULL,
    active_containers INTEGER DEFAULT 0,
    ml_inference_rpm INTEGER DEFAULT 0,
    recorded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 12. DevSecOps Deployment History
CREATE TABLE IF NOT EXISTS deployment_history (
    id VARCHAR(64) PRIMARY KEY,
    commit_sha VARCHAR(40) NOT NULL,
    environment VARCHAR(24) NOT NULL, -- 'development', 'staging', 'production'
    pipeline_status VARCHAR(24) NOT NULL, -- 'PASSED', 'FAILED', 'RUNNING', 'ROLLED_BACK'
    tests_passed INTEGER DEFAULT 0,
    tests_failed INTEGER DEFAULT 0,
    security_gate_passed BOOLEAN DEFAULT TRUE,
    deployed_by VARCHAR(64),
    deployed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 13. Security Incident Response Actions
CREATE TABLE IF NOT EXISTS incident_response_actions (
    id VARCHAR(64) PRIMARY KEY,
    alert_id VARCHAR(64) REFERENCES security_alerts(id) ON DELETE CASCADE,
    step_number INTEGER NOT NULL,
    action_name VARCHAR(128) NOT NULL,
    requires_authorization BOOLEAN DEFAULT TRUE,
    authorized_by VARCHAR(64),
    execution_status VARCHAR(32) DEFAULT 'PENDING', -- 'PENDING', 'APPROVED', 'EXECUTED'
    forensic_hash VARCHAR(64),
    executed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
