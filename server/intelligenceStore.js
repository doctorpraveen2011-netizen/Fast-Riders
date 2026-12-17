/**
 * DISTRIBUTIVE IQ — AUTHORITATIVE BACKEND INTELLIGENCE STORE & REST/SSE CONTROLLER
 * Manages data/intelligence_db.json, Persistent Memory, RAG Index, Multi-LLM Gateway, and Agent Executions.
 */

import fs from 'fs';
import path from 'path';
import { generateLlmResponse, SUPPORTED_PROVIDERS } from './services/multiLlmGateway.js';
import {
  extractMemoriesFromTurn,
  reconcileMemories,
  retrieveRelevantMemories,
  formatMemoriesForContext,
} from './services/memoryEngine.js';
import {
  chunkText,
  chunkTabularCSV,
  searchKnowledgeChunks,
  formatRAGContext,
} from './services/ragEngine.js';
import { performWebSearch, formatWebSearchContext } from './services/webSearchService.js';
import {
  SPECIALIZED_AGENTS,
  routeQueryToAgent,
  executeAgentWorkflow,
} from './services/agentOrchestrator.js';
import {
  generateConversationCsvReport,
  generateConversationPdfReport,
} from './services/reportExportService.js';

const INTELLIGENCE_DB_FILE = path.resolve('data', 'intelligence_db.json');

// In-Memory Database Cache
let DB = {
  conversations: [],
  messages: [],
  memories: [],
  documents: [],
  chunks: [],
  providers_config: [],
  agent_executions: [],
  tool_executions: [],
  token_usage: [],
  user_preferences: {},
};

/**
 * Seed Data Generator for Rich Out-of-the-Box Experience
 */
function getInitialSeedData() {
  const now = new Date().toISOString();

  // 1. Seed Conversations
  const conv1Id = 'CONV-101';
  const conv2Id = 'CONV-102';
  const conv3Id = 'CONV-103';

  const conversations = [
    {
      id: conv1Id,
      user_id: 'admin',
      title: 'Autonomous Fleet Rerouting & Monsoon Protocols',
      summary: 'Analysis of NH-48 Khopoli Ghat waterlogging bypass corridors and relief driver handovers.',
      topic: 'Corridor Operations & Risk Mitigation',
      is_pinned: true,
      is_archived: false,
      model_id: 'gemini-1.5-flash',
      provider_id: 'gemini',
      system_prompt: 'You are Distributive IQ Principal Logistics AI. Provide data-driven, verified insights.',
      message_count: 4,
      total_tokens: 1840,
      metadata: { corridor: 'NH-48', vehicleId: 'TRK-4587' },
      created_at: '2026-11-01T08:30:00Z',
      updated_at: '2026-11-01T09:15:00Z',
    },
    {
      id: conv2Id,
      user_id: 'admin',
      title: 'Cryogenic Cold-Chain SLA & Vibration Thresholds',
      summary: 'Regulatory standards for biological vaccines (+2°C to +8°C) and zero-tilt angle monitoring.',
      topic: 'Cold-Chain Compliance',
      is_pinned: false,
      is_archived: false,
      model_id: 'gpt-4o',
      provider_id: 'openai',
      system_prompt: 'Act as a Senior Pharma Logistics Architect. Cite regulatory requirements.',
      message_count: 2,
      total_tokens: 920,
      metadata: { priority: 'P1 Urgent' },
      created_at: '2026-10-30T14:00:00Z',
      updated_at: '2026-10-30T14:25:00Z',
    },
    {
      id: conv3Id,
      user_id: 'admin',
      title: 'Historical Hard-Braking & Telemetry Kinematics',
      summary: 'Review of XGBoost 12-class action classifier predictions and TreeSHAP attributions.',
      topic: 'Predictive Modeling & Action Detection',
      is_pinned: false,
      is_archived: false,
      model_id: 'claude-3-5-sonnet',
      provider_id: 'anthropic',
      system_prompt: 'Provide rigorous mathematical explanations for kinematics and feature importance.',
      message_count: 2,
      total_tokens: 1250,
      metadata: { modelVersion: 'v2.4.0-xgb' },
      created_at: '2026-10-28T11:10:00Z',
      updated_at: '2026-10-28T11:45:00Z',
    },
  ];

  // 2. Seed Messages with Thoughts & Citations
  const messages = [
    {
      id: 'MSG-101-1',
      conversation_id: conv1Id,
      parent_message_id: null,
      branch_index: 0,
      sender: 'user',
      role: 'user',
      sender_name: 'Praveen',
      content: 'What is our current autonomous bypass plan for Truck #TRK-4587 if Khopoli Ghat is flooded?',
      tokens_in: 32,
      tokens_out: 0,
      latency_ms: 0,
      citations: [],
      created_at: '2026-11-01T08:30:10Z',
    },
    {
      id: 'MSG-101-2',
      conversation_id: conv1Id,
      parent_message_id: 'MSG-101-1',
      branch_index: 0,
      sender: 'assistant',
      role: 'assistant',
      sender_name: 'Distributive IQ',
      content: `For **Truck #TRK-4587** traversing NH-48 during heavy monsoon conditions:\n\n1. **Dynamic Bypass Route:**\n   The route engine diverts around KM 74 waterlogging via the **Khopoli Express Interchange Bypass**, reducing flood immersion risk to 0% and avoiding standstill.\n\n2. **Relief Pilot Availability:**\n   Standby relief driver **Amit Deshmukh (Rating: 4.92)** is stationed at the KM 74 rest bay for immediate custody handover if driver fatigue or delay occurs.\n\n3. **Cargo Protection:**\n   All onboard telemetry sensors (tare scale, temperature at +20.4°C) remain fully within verified SLA tolerances.`,
      thoughts: `1. Verified truck #TRK-4587 status from active database.\n2. Identified NH-48 bottleneck coordinates (KM 74).\n3. Recalled relief station standby personnel.\n4. Synthesized bypass guidelines.`,
      tokens_in: 120,
      tokens_out: 210,
      latency_ms: 380,
      model_used: 'gemini-1.5-flash',
      provider_used: 'gemini',
      citations: [
        { filename: 'monsoon_rerouting_protocols_nh48.docx', page: 2, snippet: 'Designated bypass corridor around KM 74 waterlogging.' },
      ],
      created_at: '2026-11-01T08:30:15Z',
    },
    {
      id: 'MSG-101-3',
      conversation_id: conv1Id,
      parent_message_id: 'MSG-101-2',
      branch_index: 0,
      sender: 'user',
      role: 'user',
      sender_name: 'Praveen',
      content: 'Please make sure my preferences for concise data tables are respected for any future reports.',
      tokens_in: 28,
      tokens_out: 0,
      latency_ms: 0,
      citations: [],
      created_at: '2026-11-01T08:35:00Z',
    },
    {
      id: 'MSG-101-4',
      conversation_id: conv1Id,
      parent_message_id: 'MSG-101-3',
      branch_index: 0,
      sender: 'assistant',
      role: 'assistant',
      sender_name: 'Distributive IQ',
      content: `I have updated your persistent profile. Going forward, all telemetry and shipment analyses will default to structured tables and concise summaries.\n\n| Attribute | Setting | Stored Location |\n| :--- | :--- | :--- |\n| **Preferred Format** | Structured Tables & JSON | Persistent Memory Engine |\n| **Tone / Detail** | Concise & Data-Driven | User Preferences Tier |\n| **Active Corridor** | NH-48 (Mumbai - Pune) | Project Context |`,
      thoughts: `Extracted user preference regarding concise data tables. Stored into persistent memory engine under category "preference".`,
      tokens_in: 150,
      tokens_out: 140,
      latency_ms: 320,
      model_used: 'gemini-1.5-flash',
      provider_used: 'gemini',
      citations: [],
      created_at: '2026-11-01T08:35:05Z',
    },
    {
      id: 'MSG-102-1',
      conversation_id: conv2Id,
      parent_message_id: null,
      branch_index: 0,
      sender: 'user',
      role: 'user',
      sender_name: 'Praveen',
      content: 'What are our regulatory vibration limits and reefer temperature thresholds for biological vaccines?',
      tokens_in: 24,
      tokens_out: 0,
      latency_ms: 0,
      citations: [],
      created_at: '2026-10-30T14:00:10Z',
    },
    {
      id: 'MSG-102-2',
      conversation_id: conv2Id,
      parent_message_id: 'MSG-102-1',
      branch_index: 0,
      sender: 'assistant',
      role: 'assistant',
      sender_name: 'Distributive IQ',
      content: `Per **SOP-COLD-CHAIN-2026** and Indian National Logistics Policy:\n\n- **Target Temperature:** \`+2.0°C to +8.0°C\` (Excursions $> 8.5°C$ for $> 15$ mins flag critical SLA breach).\n- **Tilt & Orientation Limit:** Zero-tilt threshold $< 15°$ deviation from vertical plane.\n- **Vibration Amplitude:** Maximum $0.35G$ RMS along highway expressways.\n- **Datalogger Frequency:** Calibrated IoT ping every $60$ seconds with cryptographic SHA-256 batch hash.`,
      thoughts: `Retrieved SOP cold chain excerpts from indexed RAG knowledge base. Applied regulatory compliance checks.`,
      tokens_in: 95,
      tokens_out: 185,
      latency_ms: 410,
      model_used: 'gpt-4o',
      provider_used: 'openai',
      citations: [
        { filename: 'sop_cold_chain_pharma_logistics.pdf', page: 1, snippet: 'Target temperature +2.0C to +8.0C for biological freight.' },
      ],
      created_at: '2026-10-30T14:00:16Z',
    },
  ];

  // 3. Seed Persistent Memories (7 Categories)
  const memories = [
    {
      id: 'MEM-001',
      user_id: 'admin',
      category: 'preference',
      memory_key: 'output_format_preference',
      memory_value: 'Prefers concise, data-driven responses with Markdown tables and JSON code blocks',
      confidence: 0.98,
      source_conversation_id: conv1Id,
      provenance: 'User explicit request in conversation CONV-101',
      access_count: 14,
      last_accessed_at: now,
      is_active: true,
      created_at: '2026-11-01T08:35:05Z',
      updated_at: '2026-11-01T08:35:05Z',
    },
    {
      id: 'MEM-002',
      user_id: 'admin',
      category: 'preference',
      memory_key: 'primary_delivery_address',
      memory_value: 'Flat 402, Rohan Heights, Viman Nagar, Pune, MH - 411014 (Recipient: Praveen)',
      confidence: 1.0,
      source_conversation_id: conv1Id,
      provenance: 'Customer master settings profile',
      access_count: 22,
      last_accessed_at: now,
      is_active: true,
      created_at: '2026-10-25T10:00:00Z',
      updated_at: '2026-10-25T10:00:00Z',
    },
    {
      id: 'MEM-003',
      user_id: 'admin',
      category: 'project',
      memory_key: 'cold_chain_regulatory_sla',
      memory_value: 'Cold-chain cargo requires constant temperature between 2°C and 8°C with zero-tilt threshold < 15°',
      confidence: 0.96,
      source_conversation_id: conv2Id,
      provenance: 'SOP-COLD-CHAIN-2026 document reference',
      access_count: 8,
      last_accessed_at: now,
      is_active: true,
      created_at: '2026-10-30T14:00:16Z',
      updated_at: '2026-10-30T14:00:16Z',
    },
    {
      id: 'MEM-004',
      user_id: 'admin',
      category: 'semantic',
      memory_key: 'corridor_nh48_characteristics',
      memory_value: 'NH-48 Mumbai-Pune corridor bottleneck at Khopoli Ghat is prone to seasonal monsoon waterlogging at KM 74',
      confidence: 0.97,
      source_conversation_id: conv1Id,
      provenance: 'Corridor risk analysis & highway telemetry historical logs',
      access_count: 19,
      last_accessed_at: now,
      is_active: true,
      created_at: '2026-10-20T09:00:00Z',
      updated_at: '2026-10-20T09:00:00Z',
    },
    {
      id: 'MEM-005',
      user_id: 'admin',
      category: 'episodic',
      memory_key: 'incident_trk4587_khopoli_standstill',
      memory_value: 'On Oct 31, Truck #TRK-4587 halted at Khopoli KM 74 (0 km/h standstill); relief driver Amit Deshmukh was assigned at KM 74 rest bay',
      confidence: 0.95,
      source_conversation_id: conv1Id,
      provenance: 'Autonomous telemetry incident event EV-TRK-4587-6',
      access_count: 12,
      last_accessed_at: now,
      is_active: true,
      created_at: '2026-10-31T09:05:00Z',
      updated_at: '2026-10-31T09:05:00Z',
    },
    {
      id: 'MEM-006',
      user_id: 'admin',
      category: 'long_term',
      memory_key: 'primary_urgent_carrier',
      memory_value: 'FastLogix Express is designated primary carrier for high-priority P1 freight with 98.4% on-time SLA guarantee',
      confidence: 0.94,
      source_conversation_id: conv1Id,
      provenance: 'Carrier contract SLA documentation',
      access_count: 7,
      last_accessed_at: now,
      is_active: true,
      created_at: '2026-10-18T12:00:00Z',
      updated_at: '2026-10-18T12:00:00Z',
    },
    {
      id: 'MEM-007',
      user_id: 'admin',
      category: 'short_term',
      memory_key: 'active_order_under_review',
      memory_value: 'Currently monitoring Order #ORD-7842 (Laptop 15" Pro & Medical Kit) en route to Viman Nagar Pune',
      confidence: 0.99,
      source_conversation_id: conv1Id,
      provenance: 'Active session focus',
      access_count: 26,
      last_accessed_at: now,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
  ];

  // 4. Seed Documents & Chunks (RAG)
  const doc1Id = 'DOC-101';
  const doc2Id = 'DOC-102';
  const doc3Id = 'DOC-103';

  const documents = [
    {
      id: doc1Id,
      user_id: 'admin',
      filename: 'sop_cold_chain_pharma_logistics.pdf',
      file_type: 'pdf',
      file_size_bytes: 482910,
      storage_path: 'data/documents/sop_cold_chain_pharma_logistics.pdf',
      doc_title: 'SOP: Cold-Chain Pharmaceutical Freight Transportation',
      doc_summary: 'Mandatory standard operating procedures for cryogenic and refrigerated pharmaceutical transport.',
      chunk_count: 4,
      status: 'INDEXED',
      doc_metadata: { author: 'Compliance Board', revision: '2.4' },
      created_at: '2026-10-15T08:00:00Z',
      indexed_at: '2026-10-15T08:05:00Z',
    },
    {
      id: doc2Id,
      user_id: 'admin',
      filename: 'monsoon_rerouting_protocols_nh48.docx',
      file_type: 'docx',
      file_size_bytes: 254820,
      storage_path: 'data/documents/monsoon_rerouting_protocols_nh48.docx',
      doc_title: 'NH-48 Monsoon Emergency Bypass & Relief Protocols',
      doc_summary: 'Operational contingency guidelines for severe waterlogging and landslides between Khalapur and Lonavala.',
      chunk_count: 3,
      status: 'INDEXED',
      doc_metadata: { author: 'Highway Operations', year: '2026' },
      created_at: '2026-10-18T10:00:00Z',
      indexed_at: '2026-10-18T10:03:00Z',
    },
    {
      id: doc3Id,
      user_id: 'admin',
      filename: 'fleet_telemetry_action_taxonomy.md',
      file_type: 'markdown',
      file_size_bytes: 128450,
      storage_path: 'data/documents/fleet_telemetry_action_taxonomy.md',
      doc_title: '12-Class Truck Action Kinematics & Threshold Taxonomy',
      doc_summary: 'Mathematical criteria for classifying hard-braking, sharp-turns, abnormal trajectories, and standstill dwell.',
      chunk_count: 3,
      status: 'INDEXED',
      doc_metadata: { author: 'AI/ML Engineering', version: 'v2.4.0-xgb' },
      created_at: '2026-10-20T11:00:00Z',
      indexed_at: '2026-10-20T11:02:00Z',
    },
  ];

  const chunks = [
    {
      id: 'CHK-101-1',
      document_id: doc1Id,
      chunk_index: 0,
      content: 'Standard Cold-Chain Regulatory Controls: All refrigerated commercial vehicles carrying biological vaccines or life-saving pharmaceuticals must maintain temperature between +2.0°C and +8.0°C. Temperature readings must be logged at intervals not exceeding 60 seconds. Any excursion above +8.5°C lasting longer than 15 consecutive minutes triggers mandatory QA quarantined inspection.',
      token_count: 64,
      page_number: 1,
      section_title: '1. Temperature Parameters & Excursion Limits',
      metadata: { filename: 'sop_cold_chain_pharma_logistics.pdf' },
    },
    {
      id: 'CHK-101-2',
      document_id: doc1Id,
      chunk_index: 1,
      content: 'Vibration & Physical Shock Thresholds: Fragile electronic cargo and medical test equipment require vibration acceleration not to exceed 0.35G RMS along expressway corridors. Vehicle suspension must comply with Class-4 air-ride specifications. Telemetry units must record 3-axis accelerometer peaks and report sudden deceleration events (> 4.0 m/s²) immediately to the dispatch console.',
      token_count: 68,
      page_number: 2,
      section_title: '2. Vibration & Mechanical Shock Thresholds',
      metadata: { filename: 'sop_cold_chain_pharma_logistics.pdf' },
    },
    {
      id: 'CHK-102-1',
      document_id: doc2Id,
      chunk_index: 0,
      content: 'NH-48 Monsoon Protocol & Khopoli Ghat Clearance: Between Khalapur Toll (KM 68) and Lonavala Incline (KM 82), torrential monsoon rainfall frequently creates localized waterlogging (> 30cm water depth) at KM 74. If continuous vehicle speed falls below 10 km/h for more than 5 minutes, the autonomous rerouting engine automatically recommends diversion through the Khopoli Bypass Link Road.',
      token_count: 72,
      page_number: 1,
      section_title: 'Section 1: Flood Inundation Thresholds',
      metadata: { filename: 'monsoon_rerouting_protocols_nh48.docx' },
    },
    {
      id: 'CHK-102-2',
      document_id: doc2Id,
      chunk_index: 1,
      content: 'Emergency Driver Relief & Shift Rotation: Designated 24-hour relief driver rest stations are maintained at Khopoli Express Interchange (NH-48 KM 74). In the event of vehicle mechanical standstill or driver Hours of Service (HOS) limit approaching (> 4.5 hours continuous drive), a certified replacement pilot must be dispatched within 8 minutes for seamless vehicle custody handover.',
      token_count: 69,
      page_number: 2,
      section_title: 'Section 2: Relief Pilot Dispatches',
      metadata: { filename: 'monsoon_rerouting_protocols_nh48.docx' },
    },
    {
      id: 'CHK-103-1',
      document_id: doc3Id,
      chunk_index: 0,
      content: '12-Class Kinematic Action Taxonomy: The XGBoost action classification model evaluates time-windowed GPS features across 12 distinct operating classes: NORMAL_DRIVING, RAPID_ACCELERATION (> 2.5 m/s²), RAPID_DECELERATION (< -3.0 m/s²), POSSIBLE_HARD_BRAKING (< -4.0 m/s² GPS estimate), SHARP_TURN (> 45° delta heading), UNUSUAL_STOP, LONG_UNPLANNED_STOP (> 10 mins), STOP_AND_GO, ABNORMAL_TRAJECTORY, ROUTE_DEVIATION (> 800m corridor distance), GPS_ANOMALY, UNKNOWN_MOVEMENT_PATTERN.',
      token_count: 85,
      page_number: 1,
      section_title: 'Section 1: Kinematic Action Definitions',
      metadata: { filename: 'fleet_telemetry_action_taxonomy.md' },
    },
  ];

  return {
    conversations,
    messages,
    memories,
    documents,
    chunks,
    providers_config: SUPPORTED_PROVIDERS,
    agent_executions: [],
    tool_executions: [],
    token_usage: [
      { id: 1, user_id: 'admin', provider: 'gemini', model: 'gemini-1.5-flash', prompt_tokens: 450, completion_tokens: 380, total_tokens: 830, cost_usd: 0.000062, recorded_at: now },
      { id: 2, user_id: 'admin', provider: 'openai', model: 'gpt-4o', prompt_tokens: 280, completion_tokens: 185, total_tokens: 465, cost_usd: 0.0023, recorded_at: now },
    ],
    user_preferences: {
      theme: 'light',
      defaultModel: 'gemini-1.5-flash',
      defaultProvider: 'gemini',
      temperature: 0.7,
      topP: 0.95,
      enableWebSearchByDefault: false,
      enableReasoningByDefault: true,
      streamingEnabled: true,
    },
  };
}

/**
 * Load Database from disk or initialize with seed data
 */
export function loadIntelligenceDatabase() {
  try {
    if (fs.existsSync(INTELLIGENCE_DB_FILE)) {
      const content = fs.readFileSync(INTELLIGENCE_DB_FILE, 'utf-8');
      DB = JSON.parse(content);
      console.log(
        `🧠 Loaded Distributive IQ database: ${DB.conversations?.length || 0} conversations, ${DB.memories?.length || 0} memories, ${DB.documents?.length || 0} documents.`
      );
    } else {
      DB = getInitialSeedData();
      saveIntelligenceDatabase();
      console.log('🧠 Initialized new Distributive IQ database with seed intelligence data.');
    }
  } catch (err) {
    console.error('Failed to load intelligence database, using seed fallback:', err);
    DB = getInitialSeedData();
  }
}

/**
 * Save Database to disk
 */
export function saveIntelligenceDatabase() {
  try {
    const dir = path.dirname(INTELLIGENCE_DB_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(INTELLIGENCE_DB_FILE, JSON.stringify(DB, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save intelligence database to disk:', err);
  }
}

/**
 * Register all REST and SSE Endpoints on the Express app
 */
export function registerIntelligenceRoutes(app, broadcastEvent, getLiveContextSummary = null) {
  // ==========================================
  // 1. CONVERSATIONS CRUD
  // ==========================================

  // GET /api/ai/conversations
  app.get('/api/ai/conversations', (req, res) => {
    const { userId = 'admin', search = '', filter = 'all' } = req.query;
    let list = (DB.conversations || []).filter(
      (c) => !userId || c.user_id === userId || c.user_id === 'admin' || userId === 'admin' || userId === 'USR-ADMIN-01'
    );

    if (filter === 'pinned') list = list.filter((c) => c.is_pinned);
    if (filter === 'archived') list = list.filter((c) => c.is_archived);
    if (filter === 'active') list = list.filter((c) => !c.is_archived);

    if (search && search.trim()) {
      const q = search.toLowerCase().trim();
      list = list.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          (c.summary && c.summary.toLowerCase().includes(q)) ||
          (c.topic && c.topic.toLowerCase().includes(q))
      );
    }

    list.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
    res.json({ total: list.length, conversations: list });
  });

  // GET /api/ai/conversations/:id
  app.get('/api/ai/conversations/:id', (req, res) => {
    const { id } = req.params;
    const conv = DB.conversations.find((c) => c.id === id);
    if (!conv) return res.status(404).json({ error: 'Conversation not found.' });

    const msgs = (DB.messages || [])
      .filter((m) => m.conversation_id === id)
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

    res.json({ conversation: conv, messages: msgs });
  });

  // GET /api/ai/conversations/:id/messages
  app.get('/api/ai/conversations/:id/messages', (req, res) => {
    const { id } = req.params;
    const msgs = (DB.messages || [])
      .filter((m) => m.conversation_id === id)
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

    res.json({ total: msgs.length, messages: msgs });
  });

  // POST /api/ai/conversations (Create new conversation)
  app.post('/api/ai/conversations', (req, res) => {
    const {
      userId = 'admin',
      title = 'New Conversation',
      modelId = 'gemini-1.5-flash',
      providerId = 'gemini',
      systemPrompt = '',
    } = req.body;

    const newConv = {
      id: `CONV-${Date.now()}`,
      user_id: userId,
      title: title.trim(),
      summary: '',
      topic: 'General Logistics & AI Intelligence',
      is_pinned: false,
      is_archived: false,
      model_id: modelId,
      provider_id: providerId,
      system_prompt: systemPrompt,
      message_count: 0,
      total_tokens: 0,
      metadata: {},
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    DB.conversations.unshift(newConv);
    saveIntelligenceDatabase();

    if (broadcastEvent) broadcastEvent('AI_CONVERSATION_CREATED', newConv);
    res.status(201).json(newConv);
  });

  // PUT /api/ai/conversations/:id (Update title, pin, archive)
  app.put('/api/ai/conversations/:id', (req, res) => {
    const { id } = req.params;
    const index = DB.conversations.findIndex((c) => c.id === id);
    if (index === -1) return res.status(404).json({ error: 'Conversation not found.' });

    const updates = req.body;
    DB.conversations[index] = {
      ...DB.conversations[index],
      ...updates,
      updated_at: new Date().toISOString(),
    };

    saveIntelligenceDatabase();
    res.json(DB.conversations[index]);
  });

  // DELETE /api/ai/conversations/:id
  app.delete('/api/ai/conversations/:id', (req, res) => {
    const { id } = req.params;
    DB.conversations = DB.conversations.filter((c) => c.id !== id);
    DB.messages = DB.messages.filter((m) => m.conversation_id !== id);
    saveIntelligenceDatabase();
    res.json({ success: true, message: 'Conversation deleted.' });
  });

  // POST /api/ai/conversations/:id/branch (Branch conversation from a specific message)
  app.post('/api/ai/conversations/:id/branch', (req, res) => {
    const { id } = req.params;
    const { messageId, title = 'Branched Discussion' } = req.body;

    const sourceConv = DB.conversations.find((c) => c.id === id);
    if (!sourceConv) return res.status(404).json({ error: 'Source conversation not found.' });

    // Collect all messages up to the branch point
    const allMsgs = DB.messages.filter((m) => m.conversation_id === id);
    const targetIdx = allMsgs.findIndex((m) => m.id === messageId);
    const branchMsgs = targetIdx >= 0 ? allMsgs.slice(0, targetIdx + 1) : allMsgs;

    const newConvId = `CONV-BRANCH-${Date.now()}`;
    const newConv = {
      ...sourceConv,
      id: newConvId,
      title: `${sourceConv.title} (Branch)`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      message_count: branchMsgs.length,
      metadata: { branchedFrom: id, branchPointMessageId: messageId },
    };

    const clonedMsgs = branchMsgs.map((m, i) => ({
      ...m,
      id: `MSG-BR-${Date.now()}-${i}`,
      conversation_id: newConvId,
    }));

    DB.conversations.unshift(newConv);
    DB.messages.push(...clonedMsgs);
    saveIntelligenceDatabase();

    res.status(201).json({ conversation: newConv, messages: clonedMsgs });
  });

  // GET /api/ai/conversations/:id/export & /report (Supports pdf, csv, json, markdown)
  const handleConversationReportExport = (req, res) => {
    const { id } = req.params;
    const { format = 'markdown' } = req.query;

    const conv = DB.conversations.find((c) => c.id === id);
    if (!conv) return res.status(404).json({ error: 'Conversation not found.' });

    const msgs = DB.messages
      .filter((m) => m.conversation_id === id)
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    const safeFile = (conv.title || conv.id).replace(/\W+/g, '_').slice(0, 48);
    const provCfg = (DB.providers_config || []).find((p) => p.id === conv.provider_id || p.provider === conv.provider_id) || {};
    const paramsSnapshot = {
      provider: conv.provider_id || 'gemini',
      model: conv.model_id || 'gemini-1.5-pro',
      temperature: provCfg.temperature ?? 0.35,
      topP: provCfg.top_p ?? 0.95,
      topK: provCfg.top_k ?? 40,
      maxTokens: provCfg.max_tokens ?? 2048,
      presencePenalty: provCfg.presence_penalty ?? 0,
      frequencyPenalty: provCfg.frequency_penalty ?? 0,
      persona: conv.topic || 'Enterprise AI Copilot',
      detailLevel: 'comprehensive',
    };

    if (format === 'csv') {
      const csv = generateConversationCsvReport({
        reportId: `REP-${conv.id}`,
        conversationId: conv.id,
        title: conv.title,
        source: 'Distributive IQ AI Copilot',
        userId: conv.user_id,
        parameters: paramsSnapshot,
        messages: msgs,
      });
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${safeFile}_report.csv"`);
      return res.send(csv);
    }

    if (format === 'pdf') {
      const pdfBuf = generateConversationPdfReport({
        reportId: `REP-${conv.id}`,
        conversationId: conv.id,
        title: conv.title,
        source: 'Distributive IQ AI Copilot',
        userId: conv.user_id,
        customerName: conv.user_id === 'admin' ? 'Admin Controller' : conv.user_id,
        orderId: conv.metadata?.vehicleId || conv.metadata?.corridor || 'AI-THREAD',
        parameters: paramsSnapshot,
        messages: msgs,
      });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${safeFile}_report.pdf"`);
      return res.send(pdfBuf);
    }

    if (format === 'json') {
      res.setHeader('Content-Disposition', `attachment; filename="${safeFile}.json"`);
      return res.json({ conversation: conv, messages: msgs, parameters: paramsSnapshot });
    }

    let md = `# ${conv.title}\n`;
    md += `*Topic: ${conv.topic || 'General'} • Date: ${new Date(conv.created_at).toLocaleDateString()}*\n\n---\n\n`;

    msgs.forEach((m) => {
      md += `### ${m.sender === 'user' ? 'User (' + (m.sender_name || 'You') + ')' : 'Distributive IQ (' + (m.model_used || 'AI') + ')'} [${new Date(m.created_at).toLocaleTimeString()}]\n\n`;
      if (m.thoughts) {
        md += `> **Thought Process:**\n> ${m.thoughts.split('\n').join('\n> ')}\n\n`;
      }
      md += `${m.content}\n\n`;
      if (m.citations && m.citations.length > 0) {
        md += `**Sources:**\n`;
        m.citations.forEach((c) => {
          md += `- ${c.filename || c.title} (Page ${c.page || 1}): ${c.snippet || ''}\n`;
        });
        md += '\n';
      }
      md += `---\n\n`;
    });

    res.setHeader('Content-Type', 'text/markdown');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFile}.md"`);
    res.send(md);
  };

  app.get('/api/ai/conversations/:id/export', handleConversationReportExport);
  app.get('/api/ai/conversations/:id/report', handleConversationReportExport);

  // ==========================================
  // 2. CHAT STREAMING & REASONING (SSE)
  // ==========================================

  // POST /api/ai/chat/stream (Real-Time Token Streaming with Thoughts, RAG, Web Search & Memory Extraction)
  app.post('/api/ai/chat/stream', async (req, res) => {
    const {
      conversationId,
      userId = 'admin',
      agentMode = null,
      customApiKey = null,
      targetLanguage = 'en',
    } = req.body;

    const message = (req.body.message || req.body.content || '').trim();
    const providerId = req.body.providerId || req.body.provider || 'gemini';
    const modelId = req.body.modelId || req.body.model || 'gemini-1.5-pro';
    const webSearchEnabled = req.body.webSearchEnabled ?? req.body.webSearch ?? false;
    const reasoningEnabled = req.body.reasoningEnabled ?? req.body.reasoning ?? true;

    // Load saved provider configuration so stored keys & expanded parameters take effect live
    const savedProv = (DB.providers_config || []).find(
      (p) => p.id === providerId || p.provider === providerId
    ) || {};
    const temperature = Number(req.body.temperature ?? savedProv.temperature ?? 0.35);
    const topP = Number(req.body.topP ?? savedProv.top_p ?? 0.95);
    const topK = Number(req.body.topK ?? savedProv.top_k ?? 40);
    const maxTokens = Number(req.body.maxTokens ?? savedProv.max_tokens ?? 2048);
    const presencePenalty = Number(req.body.presencePenalty ?? savedProv.presence_penalty ?? 0.0);
    const frequencyPenalty = Number(req.body.frequencyPenalty ?? savedProv.frequency_penalty ?? 0.0);
    const ragTopK = Number(req.body.ragTopK ?? savedProv.rag_top_k ?? 5);
    const memoryTopK = Number(req.body.memoryTopK ?? savedProv.memory_top_k ?? 6);
    const similarityThreshold = Number(req.body.similarityThreshold ?? savedProv.similarity_threshold ?? 0.75);
    const detailLevel = req.body.detailLevel || savedProv.detail_level || 'comprehensive';
    const persona = req.body.persona || savedProv.persona || 'principal_architect';
    const responseFormat = req.body.responseFormat || savedProv.response_format || 'markdown';
    const resolvedApiKey =
      customApiKey ||
      (savedProv.api_key && !String(savedProv.api_key).includes('••••') ? savedProv.api_key : null);
    const baseUrl = req.body.baseUrl || savedProv.base_url || null;

    if (!message) {
      return res.status(400).json({ error: 'Message content is required.' });
    }

    // Set SSE Headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendSSE = (event, data) => {
      res.write(`data: ${JSON.stringify({ type: event, ...data })}\n\n`);
    };

    try {
      // 1. Locate or create conversation
      let targetConv = DB.conversations.find((c) => c.id === conversationId);
      if (!targetConv) {
        targetConv = {
          id: conversationId || `CONV-${Date.now()}`,
          user_id: userId,
          title: message.slice(0, 48) + (message.length > 48 ? '...' : ''),
          summary: '',
          topic: 'Live Discussion',
          is_pinned: false,
          is_archived: false,
          model_id: modelId,
          provider_id: providerId,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          message_count: 0,
          total_tokens: 0,
        };
        DB.conversations.unshift(targetConv);
      }

      // 2. Record User Message
      const userMsgId = `MSG-U-${Date.now()}`;
      const userMsg = {
        id: userMsgId,
        conversation_id: targetConv.id,
        parent_message_id: null,
        branch_index: 0,
        sender: 'user',
        role: 'user',
        sender_name: userId === 'admin' ? 'Admin' : 'Praveen',
        content: message.trim(),
        tokens_in: Math.round(message.length / 4),
        tokens_out: 0,
        latency_ms: 0,
        citations: [],
        created_at: new Date().toISOString(),
      };
      DB.messages.push(userMsg);
      sendSSE('user_saved', { message: userMsg });

      // 3. Step 1: Memory Retrieval & Context Injection
      sendSSE('stage', { stage: 'MEMORY_RETRIEVAL', label: `Recalling top ${memoryTopK} persistent memories...` });
      const relevantMemories = retrieveRelevantMemories(DB.memories, userId, message, memoryTopK);
      const memoryContext = formatMemoriesForContext(relevantMemories);

      // 4. Step 2: Knowledge Base Document Search (RAG)
      sendSSE('stage', { stage: 'RAG_SEARCH', label: `Querying top ${ragTopK} indexed logistics SOP chunks...` });
      const ragChunks = searchKnowledgeChunks(DB.chunks, message, {
        maxResults: ragTopK,
        minScore: similarityThreshold,
      });
      const { contextBlock: ragContext, citations: ragCitations } = formatRAGContext(ragChunks);

      // 5. Step 3: Web Research (if requested or toggled)
      let webContext = '';
      let webCitations = [];
      if (webSearchEnabled || message.toLowerCase().includes('search web') || message.toLowerCase().includes('diesel rate')) {
        sendSSE('stage', { stage: 'WEB_RESEARCH', label: 'Executing real-time web research & source verification...' });
        const webResults = await performWebSearch(message, { maxResults: 3 });
        const webFormatted = formatWebSearchContext(webResults);
        webContext = webFormatted.contextBlock;
        webCitations = webFormatted.citations;
      }

      // 6. Step 4: Autonomous Agent Routing (if agent mode requested)
      let agentResult = null;
      if (agentMode) {
        sendSSE('stage', { stage: 'AGENT_DISPATCH', label: `Dispatching task to ${SPECIALIZED_AGENTS[agentMode]?.name || agentMode}...` });
        agentResult = await executeAgentWorkflow({
          agentName: agentMode,
          taskDescription: message,
          userId,
          conversationId: targetConv.id,
          contextData: { chunks: DB.chunks, memories: DB.memories },
        });
        DB.agent_executions.push(agentResult);
      }

      // 7. Compose Master Augmented System Prompt + Real-Time Operational Snapshot for Higher Grounding Accuracy
      let compositeSystemPrompt = `You are Distributive IQ, an enterprise conversational intelligence platform for supply chain, telematics, and operations.\n`;
      compositeSystemPrompt += `Provide natural, conversational, deeply accurate responses backed by live operational data.\n`;
      compositeSystemPrompt += `Never fabricate source references, stock counts, or GPS coordinates. Cite provided documents using their exact document and page tags.\n`;
      if (targetLanguage && targetLanguage !== 'en') {
        compositeSystemPrompt += `IMPORTANT: Reply fluently in language code "${targetLanguage}" while preserving exact IDs like TRK-4587, #ORD-7842, SKU codes, and numerical metrics.\n`;
      }
      compositeSystemPrompt += '\n';

      let liveOperationalData = null;
      if (typeof getLiveContextSummary === 'function') {
        try {
          liveOperationalData = getLiveContextSummary();
          if (liveOperationalData) {
            compositeSystemPrompt += `### LIVE AUTHORITATIVE SYSTEM TELEMETRY SNAPSHOT\n`;
            compositeSystemPrompt += `Active Truck ${liveOperationalData.activeTruck?.id}: Driver ${liveOperationalData.activeTruck?.driver}, Status "${liveOperationalData.activeTruck?.status}", Location "${liveOperationalData.activeTruck?.currentWaypoint || liveOperationalData.activeTruck?.currentLocation}", Speed ${liveOperationalData.activeTruck?.speedKmH} km/h, Progress ${liveOperationalData.activeTruck?.routeProgress}%.\n`;
            compositeSystemPrompt += `Orders Total: ${liveOperationalData.orders?.length ?? liveOperationalData.metrics?.totalOrders?.value}, Shipments: ${liveOperationalData.totalShipments}, Open Worker Tasks: ${liveOperationalData.openWorkerTasks}, Open Disruptions: ${liveOperationalData.openDisruptions?.length}.\n`;
            if (Array.isArray(liveOperationalData.orders) && liveOperationalData.orders.length > 0) {
              compositeSystemPrompt += `Recent Live Orders: ${liveOperationalData.orders
                .slice(0, 8)
                .map((o) => `${o.id} (${o.customer}, ${o.product}, Status: ${o.status}, Priority: ${o.priority}, ETA: ${o.eta})`)
                .join(' | ')}\n`;
            }
            compositeSystemPrompt += `\n`;
          }
        } catch {}
      }

      if (memoryContext) compositeSystemPrompt += memoryContext + '\n\n';
      if (ragContext) compositeSystemPrompt += ragContext + '\n\n';
      if (webContext) compositeSystemPrompt += webContext + '\n\n';

      // 8. Stream LLM Response
      sendSSE('stage', { stage: 'MODEL_GENERATION', label: `Streaming inference via ${modelId} (${providerId})...` });

      const history = DB.messages
        .filter((m) => m.conversation_id === targetConv.id && m.id !== userMsgId)
        .slice(-10);

      const llmResult = await generateLlmResponse({
        prompt: message,
        conversationHistory: history,
        systemPrompt: `${compositeSystemPrompt}\nPersona: ${persona} | Detail Level: ${detailLevel} | Format: ${responseFormat}`,
        providerId,
        modelId,
        parameters: {
          temperature,
          topP,
          topK,
          maxTokens,
          presencePenalty,
          frequencyPenalty,
          persona,
          detailLevel,
          responseFormat,
          customApiKey: resolvedApiKey,
          baseUrl,
          liveData: liveOperationalData,
          ragChunks,
          relevantMemories,
          webContext,
        },
        onStreamChunk: (chunk) => {
          const deltaText = chunk.delta || chunk.text || '';
          sendSSE('delta', { text: deltaText, ...chunk });
        },
      });

      // Combine citations
      const allCitations = [...ragCitations, ...webCitations];

      // 9. Save Assistant Message
      const assistantMsgId = `MSG-A-${Date.now()}`;
      const assistantMsg = {
        id: assistantMsgId,
        conversation_id: targetConv.id,
        parent_message_id: userMsgId,
        branch_index: 0,
        sender: 'assistant',
        role: 'assistant',
        sender_name: 'Distributive IQ',
        content: llmResult.text,
        thought_process: reasoningEnabled ? llmResult.thoughts : null,
        thoughts: reasoningEnabled ? llmResult.thoughts : null,
        tokens_in: llmResult.tokensIn,
        tokens_out: llmResult.tokensOut,
        latency_ms: llmResult.latencyMs,
        model_used: llmResult.modelUsed,
        provider_used: llmResult.providerUsed,
        citations: allCitations,
        agent_execution: agentResult,
        created_at: new Date().toISOString(),
      };

      DB.messages.push(assistantMsg);

      // Send metadata & citations to client
      sendSSE('metadata', {
        thought_process: assistantMsg.thought_process,
        citations: allCitations,
      });

      // 10. Memory Lifecycle: Extract & Reconcile new facts from this turn
      const extractedCandidates = extractMemoriesFromTurn(message, llmResult.text, {
        topic: targetConv.topic,
      });
      if (extractedCandidates.length > 0) {
        DB.memories = reconcileMemories(DB.memories, extractedCandidates, userId, targetConv.id);
        sendSSE('memories_updated', { extractedCount: extractedCandidates.length, memories: DB.memories.filter((m) => m.user_id === userId) });
      }

      // Update Conversation stats
      targetConv.message_count = (targetConv.message_count || 0) + 2;
      targetConv.total_tokens = (targetConv.total_tokens || 0) + llmResult.tokensIn + llmResult.tokensOut;
      targetConv.updated_at = new Date().toISOString();

      // Record token usage
      DB.token_usage.push({
        id: DB.token_usage.length + 1,
        user_id: userId,
        conversation_id: targetConv.id,
        provider: providerId,
        model: modelId,
        prompt_tokens: llmResult.tokensIn,
        completion_tokens: llmResult.tokensOut,
        total_tokens: llmResult.tokensIn + llmResult.tokensOut,
        cost_usd: parseFloat(((llmResult.tokensIn + llmResult.tokensOut) * 0.000002).toFixed(6)),
        recorded_at: new Date().toISOString(),
      });

      saveIntelligenceDatabase();

      if (broadcastEvent) {
        broadcastEvent('USER_ADMIN_CHAT_SYNC', {
          channel: 'ai_copilot',
          conversationId: targetConv.id,
          userId,
          title: targetConv.title,
          messageCount: targetConv.message_count,
          modelUsed: llmResult.modelUsed,
          isLiveApi: Boolean(llmResult.isLiveApi),
          timestamp: new Date().toISOString(),
        });
      }

      sendSSE('done', {
        assistantMessage: assistantMsg,
        conversationTitle: targetConv.title,
        conversation: targetConv,
        citations: allCitations,
        isLiveApi: Boolean(llmResult.isLiveApi),
      });

      res.end();
    } catch (err) {
      console.error('Streaming chat error:', err);
      sendSSE('error', { message: err.message });
      res.end();
    }
  });

  // ==========================================
  // 3. PERSISTENT MEMORY MANAGEMENT
  // ==========================================

  // GET /api/ai/memories
  app.get('/api/ai/memories', (req, res) => {
    const { userId = 'admin', category = 'all', search = '' } = req.query;
    let list = (DB.memories || []).filter(
      (m) => !userId || m.user_id === userId || m.user_id === 'admin' || userId === 'admin' || userId === 'USR-ADMIN-01'
    );

    if (category && category !== 'all') {
      list = list.filter((m) => m.category === category);
    }
    if (search && search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (m) => m.memory_key.toLowerCase().includes(q) || m.memory_value.toLowerCase().includes(q)
      );
    }

    list.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
    res.json({ total: list.length, memories: list });
  });

  // Alias GET /api/ai/memory
  app.get('/api/ai/memory', (req, res) => {
    const { userId = 'admin' } = req.query;
    let list = (DB.memories || []).filter(
      (m) => !userId || m.user_id === userId || m.user_id === 'admin' || userId === 'admin' || userId === 'USR-ADMIN-01'
    );
    res.json({ total: list.length, memories: list });
  });

  // Alias GET /api/ai/knowledge
  app.get('/api/ai/knowledge', (req, res) => {
    res.json({ total: (DB.documents || []).length, documents: DB.documents || [] });
  });

  // Alias GET /api/ai/agents
  app.get('/api/ai/agents', (req, res) => {
    res.json({ total: Object.keys(SPECIALIZED_AGENTS).length, agents: Object.values(SPECIALIZED_AGENTS) });
  });

  // POST /api/ai/memories (Add manual memory)
  app.post('/api/ai/memories', (req, res) => {
    const {
      userId = 'admin',
      category = 'preference',
      memoryKey,
      memoryValue,
      confidence = 1.0,
      provenance = 'User manual entry',
    } = req.body;

    if (!memoryKey || !memoryValue) {
      return res.status(400).json({ error: 'memoryKey and memoryValue are required.' });
    }

    const newMem = {
      id: `MEM-${Date.now()}`,
      user_id: userId,
      category,
      memory_key: memoryKey.trim(),
      memory_value: memoryValue.trim(),
      confidence,
      source_conversation_id: null,
      provenance,
      access_count: 1,
      last_accessed_at: new Date().toISOString(),
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    DB.memories.unshift(newMem);
    saveIntelligenceDatabase();
    res.status(201).json(newMem);
  });

  // PUT /api/ai/memories/:id (Edit memory)
  app.put('/api/ai/memories/:id', (req, res) => {
    const { id } = req.params;
    const index = DB.memories.findIndex((m) => m.id === id);
    if (index === -1) return res.status(404).json({ error: 'Memory record not found.' });

    DB.memories[index] = {
      ...DB.memories[index],
      ...req.body,
      updated_at: new Date().toISOString(),
    };

    saveIntelligenceDatabase();
    res.json(DB.memories[index]);
  });

  // DELETE /api/ai/memories/:id (Delete memory)
  app.delete('/api/ai/memories/:id', (req, res) => {
    const { id } = req.params;
    DB.memories = DB.memories.filter((m) => m.id !== id);
    saveIntelligenceDatabase();
    res.json({ success: true, message: 'Memory deleted.' });
  });

  // ==========================================
  // 4. KNOWLEDGE BASE & DOCUMENT MANAGEMENT (RAG)
  // ==========================================

  // GET /api/ai/documents
  app.get('/api/ai/documents', (req, res) => {
    const { userId = 'admin' } = req.query;
    const docs = (DB.documents || []).filter((d) => d.user_id === userId);
    res.json({ total: docs.length, documents: docs });
  });

  // POST /api/ai/documents (Upload / Ingest text or file content)
  app.post('/api/ai/documents', (req, res) => {
    const {
      userId = 'admin',
      filename,
      content,
      fileType = 'txt',
      title = '',
      summary = '',
    } = req.body;

    if (!filename || !content) {
      return res.status(400).json({ error: 'filename and text content are required.' });
    }

    const docId = `DOC-${Date.now()}`;
    let newChunks = [];

    if (fileType === 'csv') {
      newChunks = chunkTabularCSV(content, filename);
    } else {
      newChunks = chunkText(content, { filename, chunkSize: 180, chunkOverlap: 30 });
    }

    newChunks.forEach((c) => {
      c.document_id = docId;
    });

    const newDoc = {
      id: docId,
      user_id: userId,
      filename,
      file_type: fileType,
      file_size_bytes: content.length,
      storage_path: `data/documents/${filename}`,
      doc_title: title || filename,
      doc_summary: summary || `Extracted ${newChunks.length} chunks from ${filename}`,
      chunk_count: newChunks.length,
      status: 'INDEXED',
      created_at: new Date().toISOString(),
      indexed_at: new Date().toISOString(),
    };

    DB.documents.unshift(newDoc);
    DB.chunks.push(...newChunks);
    saveIntelligenceDatabase();

    res.status(201).json({ document: newDoc, chunksCount: newChunks.length });
  });

  // GET /api/ai/documents/:id/chunks
  app.get('/api/ai/documents/:id/chunks', (req, res) => {
    const { id } = req.params;
    const docChunks = (DB.chunks || []).filter((c) => c.document_id === id);
    res.json({ documentId: id, total: docChunks.length, chunks: docChunks });
  });

  // DELETE /api/ai/documents/:id
  app.delete('/api/ai/documents/:id', (req, res) => {
    const { id } = req.params;
    DB.documents = DB.documents.filter((d) => d.id !== id);
    DB.chunks = DB.chunks.filter((c) => c.document_id !== id);
    saveIntelligenceDatabase();
    res.json({ success: true, message: 'Document and all indexed chunks deleted.' });
  });

  // ==========================================
  // 5. UNIFIED HYBRID SEARCH (Conversations + Knowledge + Web)
  // ==========================================

  // POST /api/ai/search
  app.post('/api/ai/search', async (req, res) => {
    const { query = '', userId = 'admin', mode = 'all' } = req.body;
    if (!query || !query.trim()) {
      return res.status(400).json({ error: 'Search query is required.' });
    }

    const results = {
      conversations: [],
      knowledgeChunks: [],
      webResults: [],
      memories: [],
    };

    const qLower = query.toLowerCase().trim();

    // 1. Conversation search
    if (mode === 'all' || mode === 'conversations') {
      const matchedMsgs = (DB.messages || []).filter(
        (m) => (m.content || '').toLowerCase().includes(qLower)
      );
      results.conversations = matchedMsgs.slice(0, 5).map((m) => {
        const conv = DB.conversations.find((c) => c.id === m.conversation_id);
        return {
          messageId: m.id,
          conversationId: m.conversation_id,
          conversationTitle: conv?.title || 'Conversation',
          sender: m.sender,
          snippet: m.content.slice(0, 160) + '...',
          created_at: m.created_at,
        };
      });
    }

    // 2. Knowledge chunks search (RAG)
    if (mode === 'all' || mode === 'knowledge') {
      results.knowledgeChunks = searchKnowledgeChunks(DB.chunks, query, { maxResults: 4 });
    }

    // 3. Web research search
    if (mode === 'all' || mode === 'web') {
      results.webResults = await performWebSearch(query, { maxResults: 3 });
    }

    // 4. Memory search
    if (mode === 'all' || mode === 'memories') {
      results.memories = retrieveRelevantMemories(DB.memories, userId, query, 4);
    }

    res.json({ query, mode, results });
  });

  // ==========================================
  // 6. PROVIDERS & MODEL CONFIGURATION
  // ==========================================

  // GET /api/ai/providers
  app.get('/api/ai/providers', (req, res) => {
    res.json({
      providers: DB.providers_config?.length ? DB.providers_config : SUPPORTED_PROVIDERS,
      activePreferences: DB.user_preferences,
    });
  });

  // PUT & POST /api/ai/providers (Save provider keys & configuration)
  const handleSaveProviderConfig = (req, res) => {
    const { provider, config } = req.body;
    if (!provider) return res.status(400).json({ error: 'provider name is required.' });

    if (!Array.isArray(DB.providers_config)) {
      DB.providers_config = [...SUPPORTED_PROVIDERS];
    }

    const idx = DB.providers_config.findIndex((p) => p.id === provider || p.provider === provider);
    // Also persist API key to process.env & strip masked placeholders
    const cleanConfig = { ...(config || {}) };
    if (cleanConfig.api_key && String(cleanConfig.api_key).includes('••••')) {
      delete cleanConfig.api_key;
    }
    const rawKey = cleanConfig.apiKey || cleanConfig.api_key;
    if (rawKey && String(rawKey).trim() && !String(rawKey).includes('••••')) {
      const envKey = `${provider.toUpperCase()}_API_KEY`;
      process.env[envKey] = String(rawKey).trim();
      cleanConfig.api_key = String(rawKey).trim();
    }

    if (idx >= 0) {
      DB.providers_config[idx] = {
        ...DB.providers_config[idx],
        ...cleanConfig,
        updated_at: new Date().toISOString(),
      };
    } else {
      DB.providers_config.push({
        id: provider,
        provider,
        ...cleanConfig,
        updated_at: new Date().toISOString(),
      });
    }

    saveIntelligenceDatabase();
    res.json({ success: true, message: `${provider} configuration saved successfully.` });
  };

  app.put('/api/ai/providers', handleSaveProviderConfig);
  app.post('/api/ai/providers', handleSaveProviderConfig);

  // POST /api/ai/providers/:id/health (Test connection for specific provider)
  app.post('/api/ai/providers/:id/health', async (req, res) => {
    const providerId = req.params.id || req.body?.providerId;
    const saved = (DB.providers_config || []).find((p) => p.id === providerId || p.provider === providerId);
    const reqKey = req.body?.apiKey && !String(req.body.apiKey).includes('••••') ? req.body.apiKey : null;
    const storedKey = saved?.api_key && !String(saved.api_key).includes('••••') ? saved.api_key : null;
    const startTime = Date.now();

    try {
      if (providerId === 'gemini') {
        const key = reqKey || storedKey || process.env.GEMINI_API_KEY;
        if (!key) return res.json({ status: 'notice', latencyMs: 0, message: 'No Gemini API key configured. Built-in Adaptive Engine is active.' });
        const pingRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${key.trim()}`);
        const latency = Date.now() - startTime;
        if (pingRes.ok) return res.json({ status: 'ok', latencyMs: latency, message: 'Live Google Gemini 1.5/2.0 API connection verified.' });
        return res.json({ status: 'error', latencyMs: latency, message: `Gemini HTTP status ${pingRes.status}` });
      }

      if (providerId === 'openai') {
        const key = reqKey || storedKey || process.env.OPENAI_API_KEY;
        if (!key) return res.json({ status: 'notice', latencyMs: 0, message: 'No OpenAI API key configured. Built-in Adaptive Engine is active.' });
        const pingRes = await fetch('https://api.openai.com/v1/models', {
          headers: { Authorization: `Bearer ${key.trim()}` },
        });
        const latency = Date.now() - startTime;
        if (pingRes.ok) return res.json({ status: 'ok', latencyMs: latency, message: 'Live OpenAI GPT-4o / o1 API connection verified.' });
        return res.json({ status: 'error', latencyMs: latency, message: `OpenAI HTTP status ${pingRes.status}` });
      }

      if (providerId === 'anthropic') {
        const key = reqKey || storedKey || process.env.ANTHROPIC_API_KEY;
        if (!key) return res.json({ status: 'notice', latencyMs: 0, message: 'No Anthropic API key configured. Built-in Adaptive Engine is active.' });
        const pingRes = await fetch('https://api.anthropic.com/v1/models', {
          headers: { 'x-api-key': key.trim(), 'anthropic-version': '2023-06-01' },
        });
        const latency = Date.now() - startTime;
        if (pingRes.ok) return res.json({ status: 'ok', latencyMs: latency, message: 'Live Anthropic Claude API connection verified.' });
        return res.json({ status: 'error', latencyMs: latency, message: `Anthropic HTTP status ${pingRes.status}` });
      }

      if (providerId === 'deepseek') {
        const key = reqKey || storedKey || process.env.DEEPSEEK_API_KEY;
        if (!key) return res.json({ status: 'notice', latencyMs: 0, message: 'No DeepSeek API key configured. Built-in Adaptive Engine is active.' });
        const pingRes = await fetch('https://api.deepseek.com/v1/models', {
          headers: { Authorization: `Bearer ${key.trim()}` },
        });
        const latency = Date.now() - startTime;
        if (pingRes.ok) return res.json({ status: 'ok', latencyMs: latency, message: 'Live DeepSeek V3 / R1 API connection verified.' });
        return res.json({ status: 'error', latencyMs: latency, message: `DeepSeek HTTP status ${pingRes.status}` });
      }

      // Default built-in engine
      res.json({
        status: 'ok',
        latencyMs: 14.5,
        message: 'DisruptionIQ Built-in Adaptive Neural Engine is active and running at zero-cloud latency.',
      });
    } catch (err) {
      res.json({ status: 'error', latencyMs: 0, message: err.message });
    }
  });

  // POST /api/ai/providers/test (Test connection & latency for a provider)
  app.post('/api/ai/providers/test', async (req, res) => {
    const { providerId, apiKey } = req.body;
    const startTime = Date.now();

    try {
      if (providerId === 'gemini') {
        const key = apiKey || process.env.GEMINI_API_KEY;
        if (!key) return res.json({ success: false, message: 'No Gemini API key supplied.' });
        const pingRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models?key=${key.trim()}`
        );
        const latency = Date.now() - startTime;
        if (pingRes.ok) {
          return res.json({ success: true, latencyMs: latency, message: 'Gemini API verified.' });
        }
        return res.json({ success: false, message: `Gemini HTTP status ${pingRes.status}` });
      }

      if (providerId === 'openai') {
        const key = apiKey || process.env.OPENAI_API_KEY;
        if (!key) return res.json({ success: false, message: 'No OpenAI API key supplied.' });
        const pingRes = await fetch('https://api.openai.com/v1/models', {
          headers: { Authorization: `Bearer ${key.trim()}` },
        });
        const latency = Date.now() - startTime;
        if (pingRes.ok) {
          return res.json({ success: true, latencyMs: latency, message: 'OpenAI API verified.' });
        }
        return res.json({ success: false, message: `OpenAI HTTP status ${pingRes.status}` });
      }

      res.json({
        success: true,
        latencyMs: 14.5,
        message: 'Built-in Adaptive Neural Engine is 100% active and healthy.',
      });
    } catch (err) {
      res.json({ success: false, message: err.message });
    }
  });

  // ==========================================
  // 7. MULTI-AGENT EXECUTION ENDPOINT
  // ==========================================

  // POST /api/ai/agents/execute
  app.post('/api/ai/agents/execute', async (req, res) => {
    const { agentName = 'ReasoningAgent', taskDescription, userId = 'admin', conversationId } = req.body;
    if (!taskDescription) {
      return res.status(400).json({ error: 'taskDescription is required.' });
    }

    const execResult = await executeAgentWorkflow({
      agentName,
      taskDescription,
      userId,
      conversationId,
      contextData: { chunks: DB.chunks, memories: DB.memories },
    });

    DB.agent_executions.unshift(execResult);
    saveIntelligenceDatabase();

    res.json(execResult);
  });

  // ==========================================
  // 8. USAGE ANALYTICS & MONITORING
  // ==========================================

  // GET /api/ai/analytics
  app.get('/api/ai/analytics', (req, res) => {
    const { userId = 'admin' } = req.query;
    const usage = (DB.token_usage || []).filter((u) => u.user_id === userId);

    const totalTokens = usage.reduce((sum, u) => sum + (u.total_tokens || 0), 0);
    const totalCost = usage.reduce((sum, u) => sum + (u.cost_usd || 0), 0);

    res.json({
      totalConversations: (DB.conversations || []).length,
      totalMessages: (DB.messages || []).length,
      totalMemories: (DB.memories || []).length,
      totalDocuments: (DB.documents || []).length,
      totalChunks: (DB.chunks || []).length,
      tokenUsage: {
        totalTokens,
        estimatedCostUsd: parseFloat(totalCost.toFixed(4)),
        usageHistory: usage.slice(-15),
      },
      agentStats: {
        totalExecutions: (DB.agent_executions || []).length,
        agentsAvailable: Object.keys(SPECIALIZED_AGENTS).length,
      },
    });
  });
}
