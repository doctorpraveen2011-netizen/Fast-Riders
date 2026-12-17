import React, { useState, useEffect } from 'react';
import {
  Sliders,
  X,
  Key,
  Eye,
  EyeOff,
  Cpu,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Zap,
  Server,
  Sparkles,
} from 'lucide-react';

const PROVIDER_METADATA = {
  gemini: {
    name: 'Google Gemini',
    description: 'Fast multimodal reasoning with extended 1M+ context window',
    models: ['gemini-1.5-pro', 'gemini-1.5-flash', 'gemini-2.0-flash'],
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
  },
  openai: {
    name: 'OpenAI GPT',
    description: 'Industry standard reasoning, function calling, and structured JSON output',
    models: ['gpt-4o', 'gpt-4o-mini', 'o1-preview'],
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-50',
  },
  anthropic: {
    name: 'Anthropic Claude',
    description: 'Superior nuanced prose, coding, deep synthesis, and safety guardrails',
    models: ['claude-3-5-sonnet', 'claude-3-haiku'],
    color: 'text-amber-600',
    bgColor: 'bg-amber-50',
  },
  deepseek: {
    name: 'DeepSeek AI',
    description: 'High-efficiency deep mathematical reasoning and competitive code execution',
    models: ['deepseek-chat', 'deepseek-reasoner'],
    color: 'text-cyan-600',
    bgColor: 'bg-cyan-50',
  },
  local_engine: {
    name: 'DisruptionIQ Local Adaptive Engine',
    description: 'Zero-latency, 100% offline rule-based & heuristic supply chain intelligence',
    models: ['local-adaptive-v2', 'deterministic-evaluator'],
    color: 'text-indigo-600',
    bgColor: 'bg-indigo-50',
  },
};

export function ModelSettingsModal({ isOpen, onClose }) {
  const [providers, setProviders] = useState([]);
  const [activeTab, setActiveTab] = useState('gemini');
  const [showKey, setShowKey] = useState({});
  const [saving, setSaving] = useState(false);
  const [healthStatus, setHealthStatus] = useState({});
  const [testingHealth, setTestingHealth] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const fetchProviders = async () => {
    try {
      const res = await fetch('/api/ai/providers');
      if (res.ok) {
        const data = await res.json();
        setProviders(data.providers || []);
      }
    } catch (err) {
      console.error('Failed to fetch provider configs:', err);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchProviders();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const currentProvider = providers.find((p) => p.provider === activeTab || p.id === activeTab) || {
    provider: activeTab,
    is_active: true,
    model_name: PROVIDER_METADATA[activeTab]?.models[0] || 'default',
    api_key: '',
    temperature: 0.35,
    top_p: 0.95,
    top_k: 40,
    max_tokens: 2048,
    presence_penalty: 0.0,
    frequency_penalty: 0.0,
    rag_top_k: 5,
    memory_top_k: 6,
    similarity_threshold: 0.75,
    persona: 'principal_architect',
    detail_level: 'comprehensive',
  };

  const handleUpdateField = (field, val) => {
    setProviders((prev) => {
      const exists = prev.find((p) => p.provider === activeTab);
      if (exists) {
        return prev.map((p) => (p.provider === activeTab ? { ...p, [field]: val } : p));
      } else {
        return [...prev, { ...currentProvider, [field]: val }];
      }
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setStatusMessage('');
    try {
      const res = await fetch('/api/ai/providers', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: activeTab,
          config: currentProvider,
        }),
      });
      if (res.ok) {
        setStatusMessage('Configuration successfully saved and synced!');
        setTimeout(() => setStatusMessage(''), 3000);
      }
    } catch (err) {
      console.error('Failed to save provider config:', err);
      setStatusMessage('Error saving configuration.');
    } finally {
      setSaving(false);
    }
  };

  const handleTestHealth = async () => {
    setTestingHealth(true);
    try {
      const res = await fetch(`/api/ai/providers/${activeTab}/health`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: currentProvider.api_key || '' }),
      });
      if (res.ok) {
        const result = await res.json();
        setHealthStatus((prev) => ({
          ...prev,
          [activeTab]: {
            status: result.status,
            latencyMs: result.latencyMs,
            message: result.message,
          },
        }));
      }
    } catch (err) {
      setHealthStatus((prev) => ({
        ...prev,
        [activeTab]: {
          status: 'error',
          latencyMs: 0,
          message: err.message,
        },
      }));
    } finally {
      setTestingHealth(false);
    }
  };

  const currentMeta = PROVIDER_METADATA[activeTab] || {};
  const currentHealth = healthStatus[activeTab];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shadow-sm">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900 text-base">Multi-LLM Gateway & Parameters</h3>
                <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                  Adaptive Orchestration
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Configure provider credentials, temperature, top-P, and zero-downtime offline fallbacks
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Provider Tabs */}
        <div className="flex items-center gap-2 px-6 pt-3 border-b border-slate-100 overflow-x-auto bg-slate-50/40">
          {Object.entries(PROVIDER_METADATA).map(([id, meta]) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2 px-4 py-2 border-b-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? 'border-blue-600 text-blue-600 bg-white rounded-t-lg'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-blue-600' : 'bg-slate-300'}`} />
                {meta.name}
              </button>
            );
          })}
        </div>

        {/* Provider Detail Pane */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-white">
          {/* Header Card for Selected Provider */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-start justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h4 className="font-bold text-slate-900 text-sm">{currentMeta.name}</h4>
                {activeTab === 'local_engine' && (
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-semibold">
                    100% Reliable Offline Fallback
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">{currentMeta.description}</p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleTestHealth}
                disabled={testingHealth}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-white text-slate-700 text-xs font-medium shadow-sm transition-all cursor-pointer"
              >
                <Zap className={`w-3.5 h-3.5 text-amber-500 ${testingHealth ? 'animate-bounce' : ''}`} />
                <span>{testingHealth ? 'Testing...' : 'Test Connection'}</span>
              </button>
            </div>
          </div>

          {/* Health Status Result */}
          {currentHealth && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
                currentHealth.status === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}
            >
              <div className="flex items-center gap-2">
                {currentHealth.status === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                )}
                <span>{currentHealth.message}</span>
              </div>
              {currentHealth.latencyMs && (
                <span className="font-mono text-[11px] font-semibold">{currentHealth.latencyMs}ms latency</span>
              )}
            </div>
          )}

          {/* Form Fields */}
          <div className="space-y-4">
            {/* Model Name */}
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">Model Variant</label>
              <select
                value={currentProvider.model_name}
                onChange={(e) => handleUpdateField('model_name', e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              >
                {(currentMeta.models || []).map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            {/* API Key (if not local) */}
            {activeTab !== 'local_engine' && (
              <div>
                <label className="text-xs font-semibold text-slate-700 flex items-center justify-between mb-1.5">
                  <span>Custom API Key</span>
                  <span className="text-[11px] text-slate-400 font-normal">Stored securely in environment & database</span>
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showKey[activeTab] ? 'text' : 'password'}
                    placeholder={`Enter ${currentMeta.name} API Key (e.g. sk-...)`}
                    value={currentProvider.api_key || ''}
                    onChange={(e) => handleUpdateField('api_key', e.target.value)}
                    className="w-full pl-9 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 font-mono placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((prev) => ({ ...prev, [activeTab]: !prev[activeTab] }))}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showKey[activeTab] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {/* Sliders Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              {/* Temperature */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/40">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-700">Temperature</span>
                  <span className="text-xs font-mono font-bold text-blue-600">
                    {Number(currentProvider.temperature || 0.35).toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={currentProvider.temperature || 0.35}
                  onChange={(e) => handleUpdateField('temperature', parseFloat(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">0 = Deterministic, 1 = Creative</span>
              </div>

              {/* Top-P */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/40">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-700">Top-P (Nucleus)</span>
                  <span className="text-xs font-mono font-bold text-blue-600">
                    {Number(currentProvider.top_p || 0.95).toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={currentProvider.top_p || 0.95}
                  onChange={(e) => handleUpdateField('top_p', parseFloat(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">Nucleus sampling threshold</span>
              </div>

              {/* Max Tokens */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/40">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-700">Max Output Tokens</span>
                  <span className="text-xs font-mono font-bold text-blue-600">{currentProvider.max_tokens || 2048}</span>
                </div>
                <input
                  type="range"
                  min="256"
                  max="8192"
                  step="256"
                  value={currentProvider.max_tokens || 2048}
                  onChange={(e) => handleUpdateField('max_tokens', parseInt(e.target.value, 10))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">Upper bound (up to 8,192 tokens)</span>
              </div>

              {/* Top-K */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/40">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-700">Top-K Sampling</span>
                  <span className="text-xs font-mono font-bold text-blue-600">{currentProvider.top_k ?? 40}</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="100"
                  step="1"
                  value={currentProvider.top_k ?? 40}
                  onChange={(e) => handleUpdateField('top_k', parseInt(e.target.value, 10))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">Candidate token pool breadth</span>
              </div>

              {/* Presence Penalty */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/40">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-700">Presence Penalty</span>
                  <span className="text-xs font-mono font-bold text-blue-600">
                    {Number(currentProvider.presence_penalty ?? 0).toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min="-2"
                  max="2"
                  step="0.1"
                  value={currentProvider.presence_penalty ?? 0}
                  onChange={(e) => handleUpdateField('presence_penalty', parseFloat(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">Topic diversity incentive</span>
              </div>

              {/* Frequency Penalty */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/40">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-700">Frequency Penalty</span>
                  <span className="text-xs font-mono font-bold text-blue-600">
                    {Number(currentProvider.frequency_penalty ?? 0).toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min="-2"
                  max="2"
                  step="0.1"
                  value={currentProvider.frequency_penalty ?? 0}
                  onChange={(e) => handleUpdateField('frequency_penalty', parseFloat(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">Reduces repetitive phrasing</span>
              </div>

              {/* RAG Top-K Chunks */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/40">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-700">RAG Retrieval Count</span>
                  <span className="text-xs font-mono font-bold text-emerald-600">{currentProvider.rag_top_k ?? 5} chunks</span>
                </div>
                <input
                  type="range"
                  min="2"
                  max="20"
                  step="1"
                  value={currentProvider.rag_top_k ?? 5}
                  onChange={(e) => handleUpdateField('rag_top_k', parseInt(e.target.value, 10))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">SOP chunks injected per turn</span>
              </div>

              {/* Memory Recall Depth */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/40">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-700">Memory Recall Count</span>
                  <span className="text-xs font-mono font-bold text-indigo-600">{currentProvider.memory_top_k ?? 6} items</span>
                </div>
                <input
                  type="range"
                  min="2"
                  max="15"
                  step="1"
                  value={currentProvider.memory_top_k ?? 6}
                  onChange={(e) => handleUpdateField('memory_top_k', parseInt(e.target.value, 10))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">7-Tier cross-session context</span>
              </div>

              {/* Similarity Threshold */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/40">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-700">RAG Similarity Cutoff</span>
                  <span className="text-xs font-mono font-bold text-blue-600">
                    {Number(currentProvider.similarity_threshold ?? 0.75).toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min="0.3"
                  max="0.95"
                  step="0.05"
                  value={currentProvider.similarity_threshold ?? 0.75}
                  onChange={(e) => handleUpdateField('similarity_threshold', parseFloat(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">Strictness of document grounding</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="text-xs text-emerald-600 font-medium">{statusMessage}</div>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-all cursor-pointer flex items-center gap-2"
            >
              {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              <span>Save Configuration</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

