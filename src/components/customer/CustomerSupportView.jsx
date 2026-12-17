import React, { useState, useEffect, useRef } from 'react';
import { subscribeRealtimeEvent } from '../../services/realtimeEventBus';
import {
  HelpCircle,
  Star,
  Send,
  MessageSquare,
  AlertTriangle,
  CheckCircle2,
  Phone,
  Clock,
  Sparkles,
  Bot,
  User,
  ShieldCheck,
  Globe,
  Headphones,
  ExternalLink,
  ChevronRight,
  Flame,
  Sliders,
  Download,
  Key,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useSystemState } from '../../context/SystemStateContext';
import { useLanguage } from '../../context/LanguageContext';
import { useVoiceAssistant } from '../../hooks/useVoiceAssistant';

export function CustomerSupportView({ preselectedOrderId }) {
  const {
    recentOrders,
    userFeedbacks,
    submitCustomerFeedback,
    customerProfile,
    showToast,
    fetchAllData,
  } = useSystemState();
  const { language } = useLanguage();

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

  // Praveen's orders for dropdown
  const customerOrders = recentOrders.filter(
    (o) =>
      (o.customer || '').toLowerCase().includes((customerProfile?.name || 'praveen').toLowerCase()) ||
      (o.customer || '').toLowerCase().includes('praveen') ||
      (o.customer || '').toLowerCase().includes('priya') ||
      o.customerId === 'CUST-4018' ||
      o.id === '#ORD-7842' ||
      o.id === '#ORD-7621' ||
      o.id === '#ORD-7405'
  );

  // Form State
  const [selectedOrderId, setSelectedOrderId] = useState(
    preselectedOrderId || customerOrders[0]?.id || '#ORD-7842'
  );
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [category, setCategory] = useState('Packaging Quality');
  const [comment, setComment] = useState('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);

  // Active Disputes
  const disputedOrders = recentOrders.filter(
    (o) => o.status === 'Dispute Flagged' || o.status === 'Delayed'
  );

  // Two-Way Multilingual Support Chat with Executive & AI
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('auto');
  const [activeExecutive, setActiveExecutive] = useState({
    name: 'Ajay Malhotra',
    role: 'Customer Care Executive (Main Platform)',
    status: 'Online',
  });
  const [isExecutiveTakeover, setIsExecutiveTakeover] = useState(false);
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [showLlmParams, setShowLlmParams] = useState(false);
  const [llmParams, setLlmParams] = useState(() => {
    try {
      const s = localStorage.getItem('disruptioniq_llm_settings');
      if (s) return JSON.parse(s);
    } catch {}
    return {
      provider: 'gemini',
      model: 'gemini-1.5-flash',
      temperature: 0.35,
      topP: 0.95,
      topK: 40,
      maxTokens: 2048,
      presencePenalty: 0.0,
      frequencyPenalty: 0.0,
      persona: 'concierge',
      detailLevel: 'medium',
      customApiKey: '',
    };
  });
  const [apiTestResult, setApiTestResult] = useState(null);

  const chatScrollRef = useRef(null);

  // Fetch live chat from backend
  const fetchChatStream = async () => {
    try {
      const res = await fetch('/api/support/chat');
      if (res.ok) {
        const data = await res.json();
        const incoming = data.messages || [];
        setChatMessages((prev) => {
          if (prev.length === incoming.length && JSON.stringify(prev) === JSON.stringify(incoming)) {
            return prev;
          }
          return incoming;
        });
        if (data.activeExecutive) setActiveExecutive(data.activeExecutive);
        setIsExecutiveTakeover(!!data.executiveTakeover);
      }
    } catch (e) {
      console.warn('Chat poll error:', e);
    }
  };

  useEffect(() => {
    fetchChatStream();
    const interval = setInterval(fetchChatStream, 2000);
    const unsubscribe = subscribeRealtimeEvent('USER_ADMIN_CHAT_SYNC', () => {
      fetchChatStream();
    });
    return () => {
      clearInterval(interval);
      unsubscribe();
    };
  }, []);

  // Only scroll the internal chat container, NEVER scroll the main dashboard page
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatMessages]);

  // Send message to LLM / Executive
  const handleSendMessage = async (e, customText = null) => {
    if (e) e.preventDefault();
    const textToSend = customText || chatInput;
    if (!textToSend.trim()) return;

    setIsSendingChat(true);
    try {
      const res = await fetch('/api/support/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: textToSend.trim(),
          language: selectedLanguage,
          orderId: selectedOrderId,
          settings: llmParams,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const nextMsgs = data.messages || [];
        setChatMessages(nextMsgs);
        setChatInput('');
        const lastMsg = nextMsgs[nextMsgs.length - 1];
        if (autoSpeak && lastMsg && lastMsg.sender !== 'user') {
          speakText(lastMsg.text || lastMsg.content || '');
        }
        fetchAllData();
      }
    } catch {
      showToast('Error communicating with customer care.', 'error');
    } finally {
      setIsSendingChat(false);
    }
  };

  // Feedback form submit
  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      showToast('Please enter a brief review or feedback comment.', 'error');
      return;
    }

    setIsSubmittingFeedback(true);
    await submitCustomerFeedback({
      orderId: selectedOrderId,
      rating,
      category,
      comment,
    });
    setComment('');
    setIsSubmittingFeedback(false);
  };

  const LANGUAGES = [
    { code: 'auto', label: '🌐 Auto-Detect', native: 'Automatic' },
    { code: 'ta', label: '🇮🇳 தமிழ் (Tamil)', native: 'Tamil' },
    { code: 'en', label: '🇬🇧 English', native: 'English' },
    { code: 'hi', label: '🇮🇳 हिन्दी', native: 'Hindi' },
    { code: 'mr', label: '🚩 मराठी', native: 'Marathi' },
    { code: 'es', label: '🇪🇸 Español', native: 'Spanish' },
    { code: 'fr', label: '🇫🇷 Français', native: 'French' },
    { code: 'de', label: '🇩🇪 Deutsch', native: 'German' },
    { code: 'ja', label: '🇯🇵 日本語', native: 'Japanese' },
    { code: 'ar', label: '🇸🇦 العربية', native: 'Arabic' },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Top Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600">
              <Headphones className="w-4 h-4" />
            </span>
            <h2 className="font-bold text-base text-slate-900">
              Priority Customer Care Desk & Multilingual AI Concierge
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Communicate directly with Customer Care Executive {activeExecutive.name} on the Main Platform or query our high-accuracy multilingual LLM in any language.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="tel:+919822100412"
            className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl flex items-center gap-2 transition-colors cursor-pointer shadow-xs"
          >
            <Phone className="w-3.5 h-3.5 text-emerald-400" />
            <span>Executive Line: {activeExecutive.phone || '+91 98221 00412'}</span>
          </a>
        </div>
      </div>

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ========================================================= */}
        {/* LEFT COLUMN: Multilingual LLM & Executive Chat (cols: 7)  */}
        {/* ========================================================= */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col h-[580px]">
            {/* Chat Header */}
            <div className="p-3.5 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-blue-500/20 rounded-xl text-blue-400 border border-blue-400/30">
                  <Bot className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-white">
                      DisruptionIQ AI Concierge + Executive Bridge
                    </span>
                    <span className="text-[9px] font-mono bg-blue-500 text-white px-1.5 py-0.2 rounded font-bold">
                      {String(llmParams.provider || 'gemini').toUpperCase()} • T:{Number(llmParams.temperature ?? 0.35).toFixed(2)} • K:{llmParams.topK ?? 40}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400">
                    Live connected to {activeExecutive.name} ({activeExecutive.role})
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowLlmParams(!showLlmParams)}
                  className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] font-bold text-slate-200 flex items-center gap-1 cursor-pointer"
                  title="Configure Live LLM API & Parameters"
                >
                  <Sliders className="w-3 h-3 text-blue-400" />
                  <span>LLM Params</span>
                </button>
                <span className="flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-500/40 font-bold font-mono">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  {isExecutiveTakeover ? 'EXECUTIVE TAKEOVER' : 'AI ACTIVE'}
                </span>
              </div>
            </div>

            {/* Expandable Live LLM API & Expanded Parameters Panel */}
            {showLlmParams && (
              <div className="p-3 bg-slate-800 text-slate-100 border-b border-slate-700 text-[11px] space-y-2.5">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">Live Provider</label>
                    <select
                      value={llmParams.provider || 'gemini'}
                      onChange={(e) => setLlmParams({ ...llmParams, provider: e.target.value })}
                      className="w-full p-1 bg-slate-900 border border-slate-700 rounded text-white text-[11px]"
                    >
                      <option value="gemini">Google Gemini</option>
                      <option value="openai">OpenAI GPT</option>
                      <option value="anthropic">Anthropic Claude</option>
                      <option value="deepseek">DeepSeek V3/R1</option>
                      <option value="local_engine">Local Adaptive</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">Temp: {Number(llmParams.temperature ?? 0.35).toFixed(2)}</label>
                    <input
                      type="range" min="0" max="1" step="0.05"
                      value={llmParams.temperature ?? 0.35}
                      onChange={(e) => setLlmParams({ ...llmParams, temperature: parseFloat(e.target.value) })}
                      className="w-full accent-blue-500 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">Top-P: {Number(llmParams.topP ?? 0.95).toFixed(2)} | Top-K: {llmParams.topK ?? 40}</label>
                    <input
                      type="range" min="1" max="100" step="1"
                      value={llmParams.topK ?? 40}
                      onChange={(e) => setLlmParams({ ...llmParams, topK: parseInt(e.target.value, 10) })}
                      className="w-full accent-cyan-400 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">Max Tokens: {llmParams.maxTokens ?? 2048}</label>
                    <input
                      type="range" min="256" max="8192" step="256"
                      value={llmParams.maxTokens ?? 2048}
                      onChange={(e) => setLlmParams({ ...llmParams, maxTokens: parseInt(e.target.value, 10) })}
                      className="w-full accent-emerald-400 cursor-pointer"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="password"
                    placeholder="Optional Live API Key (Gemini / OpenAI / Anthropic / DeepSeek)"
                    value={llmParams.customApiKey || ''}
                    onChange={(e) => setLlmParams({ ...llmParams, customApiKey: e.target.value })}
                    className="flex-1 min-w-[200px] px-2.5 py-1 bg-slate-900 border border-slate-700 rounded text-[11px] font-mono text-white"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const r = await fetch('/api/support/test-connection', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ provider: llmParams.provider, apiKey: llmParams.customApiKey }),
                      });
                      if (r.ok) setApiTestResult(await r.json());
                    }}
                    className="px-2.5 py-1 bg-slate-700 hover:bg-slate-600 rounded font-bold cursor-pointer"
                  >
                    Test Live API
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      localStorage.setItem('disruptioniq_llm_settings', JSON.stringify(llmParams));
                      await fetch('/api/support/settings', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(llmParams),
                      });
                      showToast('Live LLM parameters saved & synced with Admin!', 'success');
                      setShowLlmParams(false);
                    }}
                    className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded font-bold cursor-pointer"
                  >
                    Apply & Sync
                  </button>
                </div>
                {apiTestResult && (
                  <div className={`text-[10px] font-mono ${apiTestResult.success ? 'text-emerald-400' : 'text-amber-300'}`}>
                    {apiTestResult.message}
                  </div>
                )}
              </div>
            )}

            {/* Language Selector Pills */}
            <div className="p-2 bg-slate-100/80 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto text-[11px]">
              <span className="text-slate-500 font-bold flex items-center gap-1 px-1 whitespace-nowrap">
                <Globe className="w-3.5 h-3.5 text-blue-600" />
                Language:
              </span>
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setSelectedLanguage(lang.code)}
                  className={`px-2.5 py-1 rounded-lg font-semibold text-[10px] whitespace-nowrap transition-colors cursor-pointer ${
                    selectedLanguage === lang.code
                      ? 'bg-blue-600 text-white font-bold shadow-2xs'
                      : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-200'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>

            {/* Conversation Messages */}
            <div ref={chatScrollRef} className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50/40 text-xs">
              {chatMessages.map((msg, i) => {
                if (msg.sender === 'system') {
                  return (
                    <div key={msg.id || i} className="text-center my-1.5">
                      <span className="text-[10px] font-medium bg-slate-200/90 text-slate-700 px-3 py-1 rounded-full font-mono">
                        {msg.text}
                      </span>
                    </div>
                  );
                }

                const isMe = msg.sender === 'customer' || msg.sender === 'user';
                const isExec = msg.sender === 'executive';

                return (
                  <div
                    key={msg.id || i}
                    className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                  >
                    <div className="flex items-center gap-1.5 mb-1 px-1">
                      <span className="font-bold text-[11px] text-slate-700">
                        {isMe ? `You (${customerProfile?.name || 'praveen'})` : msg.senderName || 'Concierge'}
                      </span>
                      {isExec && (
                        <span className="text-[9px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded border border-amber-300">
                          MAIN DASHBOARD EXECUTIVE
                        </span>
                      )}
                      <span className="text-[10px] text-slate-400">{msg.timestamp}</span>
                    </div>

                    <div
                      className={`max-w-[85%] p-3.5 rounded-2xl leading-relaxed whitespace-pre-wrap ${
                        isMe
                          ? 'bg-blue-600 text-white rounded-br-xs shadow-xs'
                          : isExec
                          ? 'bg-amber-50 border border-amber-300 text-amber-950 rounded-bl-xs shadow-xs font-medium'
                          : 'bg-white border border-slate-200 text-slate-800 rounded-bl-xs shadow-xs'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quick Multi-Language Prompts */}
            <div className="p-2 bg-slate-100 border-t border-slate-200 flex items-center gap-2 overflow-x-auto text-[11px]">
              <span className="text-slate-500 font-bold whitespace-nowrap px-1">Quick:</span>
              <button
                type="button"
                onClick={() =>
                  handleSendMessage(
                    null,
                    'Where is my truck right now and when will it arrive?'
                  )
                }
                className="px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-700 rounded-lg border border-slate-200 whitespace-nowrap cursor-pointer transition-colors"
              >
                "Where is my truck right now?"
              </button>
              <button
                type="button"
                onClick={() =>
                  handleSendMessage(null, 'गाड़ी अभी कहाँ तक पहुंची है और कब तक आएगी?')
                }
                className="px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-700 rounded-lg border border-slate-200 whitespace-nowrap cursor-pointer transition-colors"
              >
                "गाड़ी अभी कहाँ तक पहुंची है?" (Hindi)
              </button>
              <button
                type="button"
                onClick={() =>
                  handleSendMessage(null, 'माझं पार्सल कधी पोहोचणार आहे?')
                }
                className="px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-700 rounded-lg border border-slate-200 whitespace-nowrap cursor-pointer transition-colors"
              >
                "माझं पार्सल कधी पोहोचणार आहे?" (Marathi)
              </button>
              <button
                type="button"
                onClick={() =>
                  handleSendMessage(
                    null,
                    'I would like to speak directly with Customer Care Executive Ajay Malhotra'
                  )
                }
                className="px-2.5 py-1 bg-white hover:bg-slate-50 text-blue-700 font-bold rounded-lg border border-blue-200 whitespace-nowrap cursor-pointer transition-colors"
              >
                "Connect to Executive Ajay Malhotra"
              </button>
            </div>

            {/* Post-Conversation Report Export & Admin Sync Strip */}
            <div className="px-3 py-1.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-slate-600">Generate Conversation Report &amp; Sync to Admin:</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    window.open(`/api/support/chat/report?format=pdf&orderId=${encodeURIComponent(selectedOrderId)}`, '_blank');
                    showToast('Downloading Conversation PDF Report...', 'success');
                  }}
                  className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  <span>PDF Report</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    window.open(`/api/support/chat/report?format=csv&orderId=${encodeURIComponent(selectedOrderId)}`, '_blank');
                    showToast('Downloading Conversation CSV Report...', 'success');
                  }}
                  className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  <span>CSV Report</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const r = await fetch('/api/support/chat/sync-report', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        orderId: selectedOrderId,
                        customerName: customerProfile?.name || 'Praveen',
                        generatedBy: 'Customer Support LLM Chatbot',
                      }),
                    });
                    if (r.ok) {
                      const d = await r.json();
                      showToast(`Published ${d.report?.reportId} to Admin Reports Archive!`, 'success');
                      fetchAllData();
                    }
                  }}
                  className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold cursor-pointer"
                >
                  Publish to Admin Reports
                </button>
              </div>
            </div>

            {/* Message Input Form with Voice Listen */}
            <form
              onSubmit={(e) => handleSendMessage(e)}
              className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
            >
              <button
                type="button"
                onClick={() => (isListening ? stopListening() : startListening())}
                className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                  isListening
                    ? 'bg-rose-600 text-white border-rose-600 animate-pulse'
                    : 'bg-slate-50 hover:bg-blue-50 text-blue-600 border-slate-200'
                }`}
                title={isListening ? 'Stop Listening' : 'Voice Listen (Speak Query)'}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => (isSpeaking ? stopSpeaking() : setAutoSpeak(!autoSpeak))}
                className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                  autoSpeak || isSpeaking
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-slate-50 text-slate-400 border-slate-200 hover:text-slate-700'
                }`}
                title={autoSpeak ? 'Spoken Replies ON' : 'Enable Spoken Replies'}
              >
                {autoSpeak || isSpeaking ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <input
                type="text"
                placeholder={
                  isListening
                    ? 'Listening via microphone...'
                    : (selectedLanguage === 'ta' || language === 'ta')
                    ? 'உங்கள் செய்தியை உள்ளிடவும்...'
                    : 'Type or speak in any language...'
                }
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                className="flex-1 p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
              />
              <button
                type="submit"
                disabled={isSendingChat || !chatInput.trim()}
                className="p-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>

        {/* ========================================================= */}
        {/* RIGHT COLUMN: Feedback Submission & Active Disputes (5 cols)*/}
        {/* ========================================================= */}
        <div className="lg:col-span-5 space-y-4">
          {/* Submit Verified Review */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                <h3 className="font-bold text-sm text-slate-900">
                  Submit Delivery Feedback & Rating
                </h3>
              </div>
              <span className="text-[10px] font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded">
                Verified
              </span>
            </div>

            <form onSubmit={handleFeedbackSubmit} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Select Order
                </label>
                <select
                  value={selectedOrderId}
                  onChange={(e) => setSelectedOrderId(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                >
                  {customerOrders.map((ord) => (
                    <option key={ord.id} value={ord.id}>
                      {ord.id} • {ord.product} ({ord.status})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Rating
                </label>
                <div className="flex items-center gap-1.5 p-2 bg-slate-50 rounded-xl border border-slate-200 w-fit">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      className="p-0.5 cursor-pointer"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          (hoverRating || rating) >= star
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 font-bold text-slate-700">
                    {rating} / 5 Stars
                  </span>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                >
                  <option value="Packaging Quality">Packaging & Cryptographic Seal</option>
                  <option value="Delivery Speed">Delivery Speed & On-Time Arrival</option>
                  <option value="Driver Politeness">Courier Professionalism</option>
                  <option value="Product Condition">Zero Variance Tare Weight</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Observations & Review
                </label>
                <textarea
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share details regarding your delivery experience..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmittingFeedback}
                className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit Verified Review</span>
              </button>
            </form>
          </div>

          {/* Active Dispute Center */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-500" />
                <h3 className="font-bold text-sm text-slate-900">
                  Active Dispute Center
                </h3>
              </div>
              <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded">
                {disputedOrders.length} Issues Flagged
              </span>
            </div>

            {disputedOrders.length === 0 ? (
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>No active claims or disputes on your account.</span>
              </div>
            ) : (
              <div className="space-y-2.5">
                {disputedOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-3 bg-rose-50/70 border border-rose-200 rounded-xl space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-rose-900 font-mono">{ord.id}</span>
                      <span className="text-[10px] font-bold bg-rose-200 text-rose-800 px-1.5 py-0.2 rounded">
                        Dispatcher Review Active
                      </span>
                    </div>
                    <div className="text-rose-800 font-medium">{ord.product}</div>
                    <p className="text-[11px] text-slate-600">
                      Safety audit in progress on Main Dashboard. Carrier supervisor assigned.
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
