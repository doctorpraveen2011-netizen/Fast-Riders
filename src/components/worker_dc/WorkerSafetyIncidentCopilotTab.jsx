import React, { useState } from 'react';
import {
  AlertTriangle,
  ShieldCheck,
  Bot,
  Send,
  CheckCircle2,
  Camera,
  Sparkles,
  Award,
  Settings2,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useVoiceAssistant } from '../../hooks/useVoiceAssistant';

export function WorkerSafetyIncidentCopilotTab({
  mode = 'incidents', // 'incidents' | 'copilot' | 'safety'
  workspace,
  onReportIncident,
  onResolveIncident,
  onToggleChecklist,
  onUpdatePolicy,
  onAskCopilot,
}) {
  const [category, setCategory] = useState('Damaged Products');
  const [location, setLocation] = useState('Aisle C1');
  const [priority, setPriority] = useState('High');
  const [description, setDescription] = useState('');
  const [photoLabel, setPhotoLabel] = useState('Dock_Incident_Photo.jpg');

  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState([
    {
      role: 'assistant',
      text: 'Hello! I am the Distributive Covering Worker Copilot. Ask me about your assigned tasks, FEFO rack locations, cold-chain thresholds, backhaul loading SOP, or safety hazards. I only cite authorized live records.',
      citations: [],
    },
  ]);
  const [asking, setAsking] = useState(false);
  const {
    isListening,
    isSpeaking,
    autoSpeak,
    setAutoSpeak,
    startListening,
    stopListening,
    speakText,
    stopSpeaking,
  } = useVoiceAssistant({
    onTranscript: (txt, isFinal) => {
      if (isFinal) setChatInput((prev) => (prev ? `${prev.trim()} ${txt}` : txt));
      else setChatInput(txt);
    },
  });

  const canSupervise =
    workspace?.role === 'warehouse_supervisor' || workspace?.role === 'warehouse_manager';
  const isManager = workspace?.role === 'warehouse_manager';

  const handleIncidentSubmit = async (e) => {
    e.preventDefault();
    await onReportIncident({
      category,
      location,
      priority,
      description: description || `${category} observed at ${location}`,
      photoEvidenceLabel: photoLabel,
    });
    setDescription('');
  };

  const handleSendChat = async (e, overridePrompt) => {
    e?.preventDefault();
    const q = overridePrompt || chatInput;
    if (!q.trim()) return;
    setChatHistory((prev) => [...prev, { role: 'user', text: q }]);
    if (!overridePrompt) setChatInput('');
    setAsking(true);
    try {
      const res = await onAskCopilot(q);
      const ans = res?.answer || 'Unable to query backend knowledge base.';
      setChatHistory((prev) => [
        ...prev,
        { role: 'assistant', text: ans, citations: res?.citations || [] },
      ]);
      if (autoSpeak) speakText(ans);
    } finally {
      setAsking(false);
    }
  };

  if (mode === 'copilot') {
    return (
      <div className="bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden flex flex-col h-[620px] text-xs">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-sm text-slate-900">Worker AI Copilot (Live Grounded Knowledge Base)</h2>
              <p className="text-[11px] text-slate-500">
                Answers strictly from authorized backend tasks, FEFO inventory, cold-chain sensors &amp; safety SOPs
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px]">
            Zero-Fabrication Citations ON
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {chatHistory.map((m, idx) => (
            <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-2xl rounded-2xl p-3.5 whitespace-pre-line ${
                  m.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-50 border border-slate-200 text-slate-800'
                }`}
              >
                <div>{m.text}</div>
                {Array.isArray(m.citations) && m.citations.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-slate-200/70 flex flex-wrap gap-1.5">
                    {m.citations.map((c, ci) => (
                      <span
                        key={ci}
                        className="px-2 py-0.5 rounded bg-white border border-slate-200 font-mono text-[10px] text-blue-700 font-semibold"
                      >
                        [{c.source}: {c.ref}]
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="p-3 border-t border-slate-200 bg-slate-50 space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {[
              'Show my open picking & packing tasks',
              'Check cold-chain temperature alerts',
              'What is the Backhaul return loading SOP?',
              'List FEFO inventory racks',
            ].map((prompt) => (
              <button
                key={prompt}
                onClick={(e) => handleSendChat(e, prompt)}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 border border-slate-200 text-slate-700 font-semibold cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form onSubmit={handleSendChat} className="flex gap-2">
            <button
              type="button"
              onClick={() => (isListening ? stopListening() : startListening())}
              className={`px-3 py-2 rounded-xl border font-bold flex items-center gap-1 cursor-pointer ${
                isListening
                  ? 'bg-rose-600 text-white border-rose-600 animate-pulse'
                  : 'bg-white hover:bg-blue-50 text-blue-600 border-slate-200'
              }`}
              title="Voice Listen (Speak Query)"
            >
              {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              <span>{isListening ? 'Listening...' : 'Listen'}</span>
            </button>
            <button
              type="button"
              onClick={() => (isSpeaking ? stopSpeaking() : setAutoSpeak(!autoSpeak))}
              className={`p-2 rounded-xl border cursor-pointer ${
                autoSpeak || isSpeaking
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-white text-slate-400 border-slate-200'
              }`}
              title="Toggle Spoken Reply"
            >
              {autoSpeak || isSpeaking ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={isListening ? 'Listening to floor operator...' : 'Ask about tasks, rack bins, cold-chain procedures, backhaul SOP...'}
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={asking}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{asking ? 'Querying...' : 'Ask Copilot'}</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (mode === 'safety') {
    const checklists = workspace?.safetyChecklists || [];
    const feedbacks = workspace?.supervisorFeedbacks || [];
    const policies = workspace?.warehousePolicies || {};

    return (
      <div className="space-y-5 text-xs">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-blue-600" />
              <span>Worker Safety, PPE, Training &amp; Holistic Performance</span>
            </h2>
            <p className="text-xs text-slate-500">
              Performance considers safety compliance, accuracy quality, supervisor feedback, training &amp; attendance (not task counts alone).
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
            Attendance: Clocked In &bull; Zero Lost-Time Incidents
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* PPE & Equipment Checklists */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
            <h3 className="font-bold text-sm text-slate-900">Shift Safety, PPE &amp; Equipment Checklists</h3>
            <div className="space-y-2">
              {checklists.map((c) => (
                <label
                  key={c.id}
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between gap-2 cursor-pointer hover:bg-slate-50"
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={Boolean(c.completed)}
                      onChange={(e) => onToggleChecklist(c.id, e.target.checked)}
                      className="w-4 h-4 accent-blue-600"
                    />
                    <span className={`font-semibold ${c.completed ? 'text-slate-900' : 'text-slate-700'}`}>{c.item}</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                      c.completed ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {c.completed ? 'VERIFIED' : 'PENDING'}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Quality, Feedback & Manager Policy */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-2.5">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Award className="w-4 h-4 text-blue-600" />
                <span>Quality &amp; Supervisor Feedback</span>
              </h3>
              {feedbacks.map((fb) => (
                <div key={fb.id} className="p-3 rounded-xl bg-blue-50/50 border border-blue-200 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{fb.from}</span>
                    <span className="font-mono font-bold text-emerald-700">Quality: {fb.qualityRating}</span>
                  </div>
                  <p className="text-slate-600">{fb.note}</p>
                </div>
              ))}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-2.5">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Settings2 className="w-4 h-4 text-blue-600" />
                <span>Warehouse Policy Configuration (Manager Only)</span>
              </h3>
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <span className="font-semibold text-slate-700">FEFO Strict Dispatch Enforcement</span>
                <button
                  onClick={() => onUpdatePolicy({ fefoStrictMode: !policies.fefoStrictMode })}
                  className={`px-3 py-1 rounded font-bold cursor-pointer ${
                    isManager
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {policies.fefoStrictMode ? 'ENABLED' : 'DISABLED'}
                </button>
              </div>
              {!isManager && (
                <div className="text-[11px] text-slate-400">
                  Switch profile role to Warehouse Manager in top bar to edit policy (enforced on backend).
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Mode: 'incidents'
  const incidents = workspace?.incidents || [];
  return (
    <div className="space-y-5 text-xs">
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
        <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-rose-600" />
          <span>Warehouse Incident &amp; Safety Hazard Reporting</span>
        </h2>
        <p className="text-xs text-slate-500">
          Report damaged products, missing inventory, equipment failures, flooding, blocked aisles, or safety hazards directly to Supervisors &amp; Admin.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <form onSubmit={handleIncidentSubmit} className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
          <h3 className="font-bold text-sm text-slate-900">Submit New Incident Report</h3>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Incident Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full p-2 rounded-lg border border-slate-200 bg-white font-semibold"
            >
              <option>Damaged Products</option>
              <option>Missing Inventory</option>
              <option>Equipment Breakdown</option>
              <option>Temperature Violation</option>
              <option>Flooding / Waterlogging</option>
              <option>Blocked Warehouse Aisle</option>
              <option>Loading Error</option>
              <option>Safety Hazard</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Warehouse Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full p-2 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full p-2 rounded-lg border border-slate-200 bg-white font-semibold"
              >
                <option>Critical</option>
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the incident or hazard clearly..."
              className="w-full p-2 rounded-lg border border-slate-200"
            />
          </div>

          <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200">
            <span className="flex items-center gap-1.5 text-slate-600 font-semibold">
              <Camera className="w-4 h-4 text-blue-600" /> Evidence Tag:
            </span>
            <input
              type="text"
              value={photoLabel}
              onChange={(e) => setPhotoLabel(e.target.value)}
              className="px-2 py-1 border border-slate-200 rounded bg-white font-mono text-[11px] w-44"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
          >
            Report Incident &amp; Alert Supervisor
          </button>
        </form>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
          <h3 className="font-bold text-sm text-slate-900">Reported Warehouse Incidents ({incidents.length})</h3>
          <div className="space-y-2.5 max-h-96 overflow-y-auto">
            {incidents.map((inc) => (
              <div key={inc.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-rose-700">{inc.id}</span>
                    <span className="font-bold text-slate-900">{inc.category}</span>
                    <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
                      {inc.priority || 'High'}
                    </span>
                  </div>
                  <div className="text-slate-600 mt-0.5">{inc.description || inc.notes}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    Location: {inc.location || 'Dock 1'} &bull; Status: <strong>{inc.status || 'Open'}</strong>
                  </div>
                </div>

                {inc.status !== 'Resolved' ? (
                  <button
                    onClick={() => onResolveIncident(inc.id)}
                    className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                      canSupervise
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                    title={canSupervise ? 'Mark resolved' : 'Supervisor or Manager role required'}
                  >
                    {canSupervise ? 'Resolve Incident' : 'Supervisor Required'}
                  </button>
                ) : (
                  <span className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Resolved
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
