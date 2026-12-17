# Distributive Covering & DisruptionIQ — Enterprise Digital Twin, AI SOC, Cloud AWS/ML & DevSecOps Architecture

## 1. Architecture Overview
- **Frontend**: React 18 + Vite 6 + Tailwind CSS + Three.js WebGL (`Logistics3DTwinCanvas.jsx`) + Leaflet Google Maps integration.
- **Primary Backend**: Express v5 (`server.js`) on port `5000` with modular domain stores:
  - `server/trajectoryStore.js` — Kalman filtering, GPS preprocessing, XGBoost action detection, TreeSHAP.
  - `server/intelligenceStore.js` — Multi-LLM Gateway, 7-tier Memory, RAG documents, 8 Autonomous Agents.
  - `server/socCloudStore.js` — 3D Digital Twin Command Center, 15% Early-Warning AI SOC, Sensitive Data DLP & Masking, RBAC, Cloud AWS/ML telemetry, DevSecOps CI/CD, Legal Adviser evidence bridge.
- **ML Sidecar Backend (Python FastAPI)**: `ml_service/main.py` on port `8001` (`uvicorn`) providing:
  - `IsolationForest`, `XGBClassifier`, `DBSCAN` risk clustering
  - `/metrics` Prometheus exposition metrics
  - `/ws/telemetry` WebSocket heartbeat stream
  - Automatic transparent fallback in Node (`server/socCloudStore.js`) when sidecar is offline.

## 2. Database Schema & Migrations
- Base schema: `database/schema.sql` (22 core tables).
- Upgrade migration: `database/migrations/002_digital_twin_soc_cloud_devsecops.sql` adding 13 enterprise tables:
  `digital_twin_assets`, `fleet_telemetry`, `logistics_incidents`, `simulation_runs`, `recovery_recommendations`, `security_events`, `security_alerts`, `sensitive_data_assets`, `access_audit_logs`, `vulnerability_findings`, `cloud_metrics`, `deployment_history`, `incident_response_actions`.

## 3. Navigation Paths
- **3D Digital Twin Command Center**: `Sidebar → Digital Twin → 3D Command Center`
- **AI Security Operations Center (SOC)**: `Sidebar → Settings → Advanced Security → Security Operations Center (SOC)`
- **Cloud Computing (AWS & ML)**: `Sidebar → Settings → Cloud Computing (AWS & ML)`
- **DevSecOps CI/CD Pipeline**: `Sidebar → Settings → DevSecOps CI/CD Pipeline`

## 4. External Provisioning & Credentials Required
The local runtime works immediately with deterministic persistence (`data/*.json`) and Python FastAPI sidecar. To enable external cloud/managed integrations in staging or production, configure `.env` using `.env.example`:
1. `VITE_GOOGLE_MAPS_API_KEY` & `GOOGLE_MAPS_SERVER_API_KEY` (Google Maps Platform).
2. `DATABASE_URL` (Amazon RDS PostgreSQL 16) & `REDIS_URL` (Amazon ElastiCache Redis).
3. `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `AWS_S3_EVIDENCE_BUCKET`, `AWS_KMS_KEY_ID`.
4. Optional Multi-LLM provider keys (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `DEEPSEEK_API_KEY`).
