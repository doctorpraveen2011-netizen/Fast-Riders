import React, { useState, useEffect, useRef } from 'react';
import { subscribeRealtimeEvent } from '../../services/realtimeEventBus';
import {
  MessageSquare,
  Send,
  User,
  Bot,
  ShieldAlert,
  Zap,
  Phone,
  CheckCircle2,
  Clock,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  Headphones,
  ExternalLink,
  RefreshCw,
  Info,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useSystemState } from '../../context/SystemStateContext';

export function CustomerCareExecutiveConsole() {
  const { showToast, fetchAllData, shipmentDetails, customerProfile } = useSystemState();

  const [messages, setMessages] = useState([]);
  const [activeExecutive, setActiveExecutive] = useState({
    name: 'Ajay Malhotra',
    role: 'Customer Care Executive (Logistics)',
    status: 'Online',
  });
  const [isTakeover, setIsTakeover] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [showDossier, setShowDossier] = useState(false);

  const chatBoxRef = useRef(null);

  // Poll chat messages from authoritative backend
  const fetchChat = async () => {
    try {
      const res = await fetch('/api/support/chat');
      if (res.ok) {
        const data = await res.json();
        const incoming = data.messages || [];
        setMessages((prev) => {
          if (prev.length === incoming.length && JSON.stringify(prev) === JSON.stringify(incoming)) {
            return prev;
          }
          return incoming;
        });
        if (data.activeExecutive) setActiveExecutive(data.activeExecutive);
        setIsTakeover(!!data.executiveTakeover);
      }
    } catch (err) {
      console.warn('Error fetching support chat:', err);
    }
  };

  useEffect(() => {
    fetchChat();
    const interval = setInterval(fetchChat, 2000);
    const unsubscribe = subscribeRealtimeEvent(
      ['USER_ADMIN_CHAT_SYNC', 'LLM_SETTINGS_UPDATED'],
      () => fetchChat()
    );
    return () => {
      clearInterval(interval);
      unsubscribe();
    };
  }, []);

  // Internal auto-scroll only (NEVER scrolls parent dashboard window)
  useEffect(() => {
    if (chatBoxRef.current) {
      chatBoxRef.current.scrollTop = chatBoxRef.current.scrollHeight;
    }
  }, [messages]);

  // Executive replies
  const handleSendReply = async (e) => {
    if (e) e.preventDefault();
    if (!replyText.trim()) return;

    setIsSending(true);
    try {
      const res = await fetch('/api/support/executive-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: replyText.trim(),
          executiveName: activeExecutive.name,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
        setReplyText('');
        showToast(`Reply dispatched directly to ${customerProfile?.name || 'Praveen'} in Customer Portal!`, 'success');
        fetchAllData();
      }
    } catch {
      showToast('Error sending executive reply.', 'error');
    } finally {
      setIsSending(false);
    }
  };

  // Toggle AI vs Executive Takeover
  const handleToggleTakeover = async () => {
    try {
      const res = await fetch('/api/support/toggle-takeover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ takeover: !isTakeover }),
      });
      if (res.ok) {
        const data = await res.json();
        setIsTakeover(data.executiveTakeover);
        setMessages(data.messages || []);
        showToast(
          data.executiveTakeover
            ? 'Executive Takeover Activated: AI auto-replies paused.'
            : 'AI Autonomous Mode Resumed: Multilingual LLM active.',
          'info'
        );
      }
    } catch {
      showToast('Failed to toggle chat mode.', 'error');
    }
  };

  // Quick Copilot response fillers
  const handleSendQuickResponse = (text) => {
    setReplyText(text);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col h-full min-h-0">
      {/* 1. Header Toolbar (Compact Medium Header) */}
      <div className="px-3 py-2 bg-slate-900 text-white flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-blue-600/30 border border-blue-400/40 flex items-center justify-center text-blue-400 shrink-0">
            <Headphones className="w-4 h-4" />
          </div>
          <div className="min-w-0 truncate">
            <div className="flex items-center gap-2">
              <span className="font-bold text-xs tracking-tight text-white truncate">
                Customer Care Desk
              </span>
              <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1 font-mono shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                SYNC
              </span>
            </div>
            <div className="text-[10px] text-slate-400 truncate">
              {customerProfile?.name || 'Praveen'} (VIP) • #ORD-7842
            </div>
          </div>
        </div>

        {/* Action Controls: Report Exports, Mode Switcher & Dossier Toggle */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => window.open('/api/support/chat/report?format=pdf&orderId=%23ORD-7842', '_blank')}
            className="px-1.5 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/30 text-[10px] font-bold cursor-pointer"
            title="Download Customer Care Conversation PDF Report"
          >
            PDF
          </button>
          <button
            onClick={() => window.open('/api/support/chat/report?format=csv&orderId=%23ORD-7842', '_blank')}
            className="px-1.5 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-400/30 text-[10px] font-bold cursor-pointer"
            title="Download Customer Care Conversation CSV"
          >
            CSV
          </button>
          <button
            onClick={async () => {
              const r = await fetch('/api/support/chat/sync-report', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ orderId: '#ORD-7842', generatedBy: 'Admin Care Desk' }),
              });
              if (r.ok) {
                const d = await r.json();
                showToast(`Archived report ${d.report?.reportId} to Reports Tab (PDF/CSV)!`, 'success');
                fetchAllData();
              }
            }}
            className="px-1.5 py-1 rounded bg-blue-500/30 hover:bg-blue-500/40 text-blue-100 border border-blue-400/30 text-[10px] font-bold cursor-pointer"
            title="Publish Conversation Report to Admin Reports Archive"
          >
            Archive
          </button>
          <button
            onClick={() => setShowDossier(!showDossier)}
            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all flex items-center gap-1 cursor-pointer border ${
              showDossier
                ? 'bg-blue-600 text-white border-blue-500'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
            }`}
            title="Toggle Customer Dossier & Telematics Context"
          >
            <Info className="w-3 h-3" />
            <span className="hidden sm:inline">Dossier</span>
            {showDossier ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>

          <button
            onClick={handleToggleTakeover}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              isTakeover
                ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-2xs'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700'
            }`}
            title="Toggle between AI Autonomous Mode and Executive Takeover"
          >
            {isTakeover ? (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                <span>Executive Live</span>
              </>
            ) : (
              <>
                <Bot className="w-3 h-3 text-blue-400" />
                <span>AI Auto Mode</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 2. Collapsible Dossier & Telematics Strip (Opens smoothly when requested) */}
      {showDossier && (
        <div className="p-2.5 bg-slate-50 border-b border-slate-200 text-xs animate-in slide-in-from-top-1 duration-150 shrink-0">
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="p-2 bg-white rounded-lg border border-slate-200">
              <span className="font-bold text-[9px] uppercase tracking-wider text-slate-400 block mb-0.5">Customer</span>
              <div className="font-bold text-slate-900">{customerProfile?.name || 'Praveen'} (VIP Premium)</div>
              <div className="text-slate-500 text-[10px]">{customerProfile?.deliveryAddress || 'Flat 402, Rohan Heights, Pune'}</div>
            </div>
            <div className="p-2 bg-white rounded-lg border border-slate-200">
              <span className="font-bold text-[9px] uppercase tracking-wider text-slate-400 block mb-0.5">Telematics</span>
              <div className="font-bold text-slate-900">Vehicle: MH-12-AB-4587</div>
              <div className="text-slate-500 text-[10px]">Driver: Rajesh Kumar • Khopoli Corridor</div>
            </div>
          </div>
        </div>
      )}

      {/* 3. Executive Fast Action Shortcuts Strip */}
      <div className="px-3 py-1.5 bg-slate-100/80 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0 text-[11px]">
        <div className="flex items-center gap-1.5 text-slate-600 font-medium truncate">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          <span className="truncate">Active Route: NH-48 Corridor • SLA: <strong className="text-rose-600">P1 Urgent</strong></span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => showToast('Emergency Green Corridor clearance broadcasted to NH-48 toll plazas!', 'success')}
            className="px-2 py-0.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold rounded-md border border-emerald-200 text-[10px] flex items-center gap-1 transition-colors cursor-pointer"
          >
            <Zap className="w-2.5 h-2.5 text-emerald-600" />
            <span>Green Corridor</span>
          </button>
          <button
            onClick={() => showToast('Radio ping dispatched to Driver Rajesh Kumar (MH-12-AB-4587).', 'info')}
            className="px-2 py-0.5 bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold rounded-md border border-blue-200 text-[10px] flex items-center gap-1 transition-colors cursor-pointer"
          >
            <Phone className="w-2.5 h-2.5 text-blue-600" />
            <span>Call Escort</span>
          </button>
        </div>
      </div>

      {/* 4. Full-Width Medium Chat Conversation Feed (Scrolls internally) */}
      <div
        ref={chatBoxRef}
        className="flex-1 min-h-0 p-3 overflow-y-auto space-y-2.5 bg-slate-50/40 text-xs"
      >
        {messages.map((msg, i) => {
          if (msg.sender === 'system') {
            return (
              <div key={msg.id || i} className="text-center my-1.5">
                <span className="text-[10px] font-semibold bg-slate-200/80 text-slate-700 px-2.5 py-0.5 rounded-full font-mono">
                  {msg.text}
                </span>
              </div>
            );
          }

          const isCustomer = msg.sender === 'customer';
          const isExec = msg.sender === 'executive';

          return (
            <div
              key={msg.id || i}
              className={`flex flex-col ${
                isExec ? 'items-end' : 'items-start'
              }`}
            >
              <div className="flex items-center gap-1.5 mb-0.5 px-1">
                <span className="font-bold text-[10px] text-slate-700">
                  {msg.senderName || (isExec ? 'Ajay Malhotra (Executive)' : isCustomer ? 'Praveen' : 'Distributive AI')}
                </span>
                {msg.language && msg.language !== 'en' && (
                  <span className="text-[8px] font-mono px-1 py-0.2 bg-blue-100 text-blue-700 rounded font-bold uppercase">
                    {msg.language}
                  </span>
                )}
                <span className="text-[9px] text-slate-400">{msg.timestamp}</span>
              </div>

              <div
                className={`max-w-[88%] px-3 py-2 rounded-xl text-xs leading-relaxed whitespace-pre-wrap shadow-2xs ${
                  isExec
                    ? 'bg-blue-600 text-white rounded-br-xs font-normal'
                    : isCustomer
                    ? 'bg-white border border-slate-200 text-slate-900 rounded-bl-xs'
                    : 'bg-emerald-50 border border-emerald-200 text-emerald-950 rounded-bl-xs'
                }`}
              >
                {msg.text}
              </div>
            </div>
          );
        })}
      </div>

      {/* 5. AI Copilot Quick Draft Suggestions (Horizontal Pill Strip) */}
      <div className="px-2.5 py-1.5 bg-slate-100/90 border-t border-slate-200 flex items-center gap-1.5 overflow-x-auto text-[10px] shrink-0">
        <span className="text-slate-500 font-bold flex items-center gap-1 whitespace-nowrap shrink-0">
          <Sparkles className="w-3 h-3 text-amber-500" />
          Copilot:
        </span>
        <button
          onClick={() =>
            handleSendQuickResponse(
              `Hello ${customerProfile?.name || 'Praveen'}, Ajay Malhotra here. I am tracking truck MH-12-AB-4587 live. Driver has safely bypassed the Khopoli waterlogging and will arrive in 25-30 minutes.`
            )
          }
          className="px-2 py-0.5 bg-white hover:bg-slate-50 text-slate-700 font-medium rounded border border-slate-200 whitespace-nowrap cursor-pointer transition-colors"
        >
          "Bypassed Khopoli corridor..."
        </button>
        <button
          onClick={() =>
            handleSendQuickResponse(
              `नमस्ते ${customerProfile?.name || 'Praveen'} जी! मुख्य डैशबोर्ड से अजय मल्होत्रा। आपकी डिलीवरी प्राथमिकता से आ रही है और एंटी-टैम्पर सील सुरक्षित है।`
            )
          }
          className="px-2 py-0.5 bg-white hover:bg-slate-50 text-slate-700 font-medium rounded border border-slate-200 whitespace-nowrap cursor-pointer transition-colors"
        >
          "नमस्ते Praveen जी! डिलीवरी सुरक्षित..."
        </button>
      </div>

      {/* 6. Executive Input & Dispatch Area */}
      <form
        onSubmit={handleSendReply}
        className="p-2 bg-white border-t border-slate-200 flex items-center gap-1.5 shrink-0"
      >
        <input
          type="text"
          placeholder={
            isTakeover
              ? 'Type official Customer Care response (Press Enter)...'
              : `Type message to ${customerProfile?.name || 'Praveen'}...`
          }
          value={replyText}
          onChange={(e) => setReplyText(e.target.value)}
          className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
        />
        <button
          type="submit"
          disabled={isSending || !replyText.trim()}
          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-xs rounded-lg shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Send</span>
        </button>
      </form>
    </div>
  );
}
