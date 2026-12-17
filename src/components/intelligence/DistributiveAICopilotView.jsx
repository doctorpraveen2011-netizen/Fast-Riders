import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Send,
  Plus,
  Search,
  Pin,
  Archive,
  Trash2,
  Edit2,
  Check,
  Copy,
  RotateCcw,
  Globe,
  Brain,
  BookOpen,
  Sliders,
  Bot,
  Paperclip,
  ChevronDown,
  ChevronUp,
  Download,
  Clock,
  Layers,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  FileText,
  Split,
  MessageSquare,
  StopCircle,
  RefreshCw,
  Loader2,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MarkdownRenderer } from './MarkdownRenderer';
import { MemoryExplorerModal } from './MemoryExplorerModal';
import { KnowledgeBaseModal } from './KnowledgeBaseModal';
import { ModelSettingsModal } from './ModelSettingsModal';
import { AgentActivityDrawer } from './AgentActivityDrawer';
import { useSystemState } from '../../context/SystemStateContext';
import { useLanguage } from '../../context/LanguageContext';
import { useVoiceAssistant } from '../../hooks/useVoiceAssistant';

const MODELS = [
  { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro', provider: 'gemini', badge: 'Fast Multimodal' },
  { id: 'gpt-4o', name: 'GPT-4o Omnimodel', provider: 'openai', badge: 'Flagship Reasoning' },
  { id: 'claude-3-5-sonnet', name: 'Claude 3.5 Sonnet', provider: 'anthropic', badge: 'Nuanced Prose' },
  { id: 'deepseek-chat', name: 'DeepSeek V3', provider: 'deepseek', badge: 'Deep Math' },
  { id: 'local-adaptive-v2', name: 'Local Adaptive Engine', provider: 'local_engine', badge: 'Offline Reliable' },
];

export function DistributiveAICopilotView() {
  const { currentUser, showToast } = useSystemState();
  const { language } = useLanguage();
  const userId = currentUser?.userId || currentUser?.id || 'admin';

  // State: Conversations & Active Chat
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);

  // State: Search & Filters
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [sidebarFilter, setSidebarFilter] = useState('active'); // 'active' | 'pinned' | 'archived'

  // State: Model Selection & Composer
  const [selectedModel, setSelectedModel] = useState(MODELS[0].id);
  const [inputText, setInputText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editText, setEditText] = useState('');

  // Feature Toggles
  const [webSearchEnabled, setWebSearchEnabled] = useState(false);
  const [reasoningEnabled, setReasoningEnabled] = useState(true);
  const [ragEnabled, setRAGEnabled] = useState(true);
  const [selectedAgent, setSelectedAgent] = useState('direct'); // 'direct' or agentName

  // Modals
  const [showMemoryModal, setShowMemoryModal] = useState(false);
  const [showKnowledgeModal, setShowKnowledgeModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showAgentDrawer, setShowAgentDrawer] = useState(false);

  // Collapsible Thoughts state
  const [expandedThoughts, setExpandedThoughts] = useState({});

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const abortControllerRef = useRef(null);
  const voiceAutoRef = useRef(false);

  const {
    isListening,
    interimText,
    speechError,
    isSpeaking,
    autoSpeak,
    setAutoSpeak,
    startListening,
    stopListening,
    speakText,
    stopSpeaking,
  } = useVoiceAssistant({
    onTranscript: (text, isFinal) => {
      if (isFinal) {
        setInputText((prev) => (prev ? `${prev.trim()} ${text}` : text));
      } else {
        setInputText(text);
      }
    },
  });
  voiceAutoRef.current = autoSpeak;

  // Auto-scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isStreaming]);

  // Fetch all conversations for user
  const fetchConversations = async () => {
    try {
      const res = await fetch(`/api/ai/conversations?userId=${userId}`);
      if (res.ok) {
        const data = await res.json();
        const convs = data.conversations || [];
        setConversations(convs);
        if (convs.length > 0 && !activeConversationId) {
          setActiveConversationId(convs[0].id);
        }
      }
    } catch (err) {
      console.error('Failed to fetch conversations:', err);
    }
  };

  useEffect(() => {
    fetchConversations();
  }, [userId]);

  // Fetch messages when active conversation changes
  useEffect(() => {
    if (!activeConversationId) return;

    const fetchMessages = async () => {
      setLoadingMessages(true);
      try {
        const res = await fetch(`/api/ai/conversations/${activeConversationId}/messages`);
        if (res.ok) {
          const data = await res.json();
          setMessages(data.messages || []);
        }
      } catch (err) {
        console.error('Failed to fetch messages:', err);
      } finally {
        setLoadingMessages(false);
      }
    };

    fetchMessages();
  }, [activeConversationId]);

  // Create New Conversation
  const handleCreateNewConversation = async () => {
    try {
      const res = await fetch('/api/ai/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          title: 'New Conversation',
          model: selectedModel,
        }),
      });
      if (res.ok) {
        const newConv = await res.json();
        setConversations((prev) => [newConv, ...prev]);
        setActiveConversationId(newConv.id);
        setMessages([]);
      }
    } catch (err) {
      console.error('Failed to create conversation:', err);
    }
  };

  // Pin / Archive Conversation
  const handleTogglePin = async (id, currentPin, e) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/ai/conversations/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPinned: !currentPin }),
      });
      if (res.ok) {
        setConversations((prev) =>
          prev.map((c) => (c.id === id ? { ...c, is_pinned: !currentPin } : c))
        );
      }
    } catch (err) {}
  };

  const handleToggleArchive = async (id, currentArchived, e) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/ai/conversations/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isArchived: !currentArchived }),
      });
      if (res.ok) {
        setConversations((prev) =>
          prev.map((c) => (c.id === id ? { ...c, is_archived: !currentArchived } : c))
        );
      }
    } catch (err) {}
  };

  const handleDeleteConversation = async (id, e) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/ai/conversations/${id}`, { method: 'DELETE' });
      if (res.ok) {
        const remaining = conversations.filter((c) => c.id !== id);
        setConversations(remaining);
        if (activeConversationId === id) {
          setActiveConversationId(remaining[0]?.id || null);
          setMessages([]);
        }
      }
    } catch (err) {}
  };

  // Export Conversation (Markdown / PDF / CSV) & Sync to Admin Reports
  const handleExport = async (format = 'markdown') => {
    if (!activeConversationId) return;
    if (format === 'pdf' || format === 'csv') {
      window.open(`/api/ai/conversations/${activeConversationId}/report?format=${format}`, '_blank');
      showToast?.(`Downloading conversation ${format.toUpperCase()} report...`, 'success');
      return;
    }
    window.open(`/api/ai/conversations/${activeConversationId}/export?format=${format}`, '_blank');
  };

  const handleSyncToAdminReports = async () => {
    if (!activeConversationId) return;
    try {
      const res = await fetch('/api/reports/from-conversation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: activeConversationId,
          title: activeConversation?.title || 'AI Copilot Thread',
          userId,
          messages,
          parameters: { model: selectedModel },
        }),
      });
      if (res.ok) {
        const d = await res.json();
        showToast?.(`Synced report ${d.report?.reportId} to Admin Reports (PDF & CSV ready)!`, 'success');
      }
    } catch {}
  };

  // Send Message with Streaming SSE
  const handleSendMessage = async (customText = null) => {
    const textToSend = customText !== null ? customText : inputText;
    if (!textToSend.trim() || isStreaming) return;

    let targetConvId = activeConversationId;

    // If no conversation exists, create one first
    if (!targetConvId) {
      try {
        const res = await fetch('/api/ai/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId,
            title: textToSend.slice(0, 32) + (textToSend.length > 32 ? '...' : ''),
            model: selectedModel,
          }),
        });
        if (res.ok) {
          const newConv = await res.json();
          targetConvId = newConv.id;
          setActiveConversationId(newConv.id);
          setConversations((prev) => [newConv, ...prev]);
        }
      } catch (err) {
        console.error('Failed to init conv:', err);
        return;
      }
    }

    // 1. Optimistic User Message
    const tempUserMsg = {
      id: `usr_${Date.now()}`,
      conversation_id: targetConvId,
      role: 'user',
      content: textToSend,
      created_at: new Date().toISOString(),
    };

    // 2. Optimistic Assistant Message with streaming placeholder
    const tempAssistantMsgId = `ast_${Date.now()}`;
    const tempAssistantMsg = {
      id: tempAssistantMsgId,
      conversation_id: targetConvId,
      role: 'assistant',
      content: '',
      thought_process: '',
      citations: [],
      created_at: new Date().toISOString(),
      model: selectedModel,
    };

    setMessages((prev) => [...prev, tempUserMsg, tempAssistantMsg]);
    setInputText('');
    setIsStreaming(true);

    // Abort controller for cancellation
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    const activeModelObj = MODELS.find((m) => m.id === selectedModel);

    try {
      const response = await fetch('/api/ai/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: abortController.signal,
        body: JSON.stringify({
          conversationId: targetConvId,
          content: textToSend,
          userId,
          model: selectedModel,
          provider: activeModelObj?.provider || 'gemini',
          webSearch: webSearchEnabled,
          reasoning: reasoningEnabled,
          enableRAG: ragEnabled,
          agentMode: selectedAgent !== 'direct' ? selectedAgent : undefined,
          targetLanguage: language,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop(); // keep last unfinished piece

        for (const line of lines) {
          if (!line.trim() || !line.startsWith('data: ')) continue;
          const jsonStr = line.replace('data: ', '').trim();
          if (jsonStr === '[DONE]') break;

          try {
            const data = JSON.parse(jsonStr);

            if (data.type === 'delta' || data.type === 'chunk' || data.type === 'token') {
              const incoming = data.text || data.delta || data.token || '';
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === tempAssistantMsgId ? { ...m, content: m.content + incoming } : m
                )
              );
            } else if (data.type === 'metadata') {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === tempAssistantMsgId
                    ? {
                        ...m,
                        thought_process: data.thought_process || m.thought_process,
                        citations: data.citations || m.citations,
                      }
                    : m
                )
              );
            } else if (data.type === 'done') {
              if (data.assistantMessage) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === tempAssistantMsgId
                      ? {
                          ...m,
                          id: data.assistantMessage.id || m.id,
                          content: data.assistantMessage.content || m.content,
                          thought_process:
                            data.assistantMessage.thought_process || m.thought_process,
                          citations: data.assistantMessage.citations || m.citations,
                        }
                      : m
                  )
                );
                if (voiceAutoRef.current && data.assistantMessage.content) {
                  speakText(data.assistantMessage.content);
                }
              }
              // Update conversation title if provided
              if (data.conversationTitle) {
                setConversations((prev) =>
                  prev.map((c) =>
                    c.id === targetConvId ? { ...c, title: data.conversationTitle } : c
                  )
                );
              }
            }
          } catch (e) {}
        }
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === tempAssistantMsgId
              ? {
                  ...m,
                  content:
                    m.content ||
                    '⚠️ Network or service connectivity glitch. The local fallback intelligence remains active.',
                }
              : m
          )
        );
      }
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  };

  const handleStopStream = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  // Regenerate Response
  const handleRegenerate = () => {
    const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user');
    if (lastUserMsg) {
      // Remove last assistant message
      setMessages((prev) => {
        const copy = [...prev];
        if (copy.length > 0 && copy[copy.length - 1].role === 'assistant') {
          copy.pop();
        }
        return copy;
      });
      handleSendMessage(lastUserMsg.content);
    }
  };

  // Filter Conversations for Sidebar
  const filteredConversations = conversations.filter((c) => {
    const matchSearch =
      !sidebarSearch || (c.title || '').toLowerCase().includes(sidebarSearch.toLowerCase());
    if (sidebarFilter === 'pinned') return matchSearch && c.is_pinned;
    if (sidebarFilter === 'archived') return matchSearch && c.is_archived;
    return matchSearch && !c.is_archived;
  });

  const activeConversation = conversations.find((c) => c.id === activeConversationId);

  return (
    <div className="flex h-full w-full bg-white text-slate-900 overflow-hidden font-sans select-none rounded-2xl border border-slate-200 shadow-sm">
      {/* ========================================================= */}
      {/* 1. LEFT CONVERSATIONS & CHAT HISTORY SIDEBAR */}
      {/* ========================================================= */}
      <div className="w-72 bg-slate-50/70 border-r border-slate-200 flex flex-col justify-between shrink-0 h-full">
        {/* Sidebar Top: New Chat & Search */}
        <div className="p-3.5 space-y-3 border-b border-slate-200/80 bg-white">
          <button
            onClick={handleCreateNewConversation}
            className="w-full py-2.5 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Intelligence Chat</span>
          </button>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search chat history..."
              value={sidebarSearch}
              onChange={(e) => setSidebarSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
            <button
              onClick={() => setSidebarFilter('active')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                sidebarFilter === 'active' ? 'bg-slate-200 text-slate-900 font-semibold' : 'hover:bg-slate-100'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setSidebarFilter('pinned')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                sidebarFilter === 'pinned' ? 'bg-slate-200 text-slate-900 font-semibold' : 'hover:bg-slate-100'
              }`}
            >
              Pinned
            </button>
            <button
              onClick={() => setSidebarFilter('archived')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                sidebarFilter === 'archived' ? 'bg-slate-200 text-slate-900 font-semibold' : 'hover:bg-slate-100'
              }`}
            >
              Archived
            </button>
          </div>
        </div>

        {/* Sidebar Middle: Conversation List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filteredConversations.length === 0 ? (
            <div className="py-10 text-center text-slate-400 text-xs">
              No conversations found
            </div>
          ) : (
            filteredConversations.map((conv) => {
              const isActive = conv.id === activeConversationId;
              return (
                <div
                  key={conv.id}
                  onClick={() => setActiveConversationId(conv.id)}
                  className={`group relative p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                    isActive
                      ? 'bg-white border-blue-500/80 shadow-xs ring-1 ring-blue-500/20'
                      : 'bg-transparent border-transparent hover:bg-slate-100/70 hover:border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2 overflow-hidden flex-1">
                    <MessageSquare
                      className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-600' : 'text-slate-400'}`}
                    />
                    <div className="truncate">
                      <span className="text-xs font-semibold text-slate-800 truncate block">
                        {conv.title || 'Untitled Session'}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {conv.model?.split('-')[0]} • {new Date(conv.updated_at || Date.now()).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {/* Actions visible on hover or if active */}
                  <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => handleTogglePin(conv.id, conv.is_pinned, e)}
                      className={`p-1 rounded hover:bg-slate-200 ${conv.is_pinned ? 'text-amber-500' : 'text-slate-400'}`}
                      title={conv.is_pinned ? 'Unpin' : 'Pin'}
                    >
                      <Pin className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => handleToggleArchive(conv.id, conv.is_archived, e)}
                      className="p-1 rounded hover:bg-slate-200 text-slate-400 hover:text-slate-600"
                      title={conv.is_archived ? 'Unarchive' : 'Archive'}
                    >
                      <Archive className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => handleDeleteConversation(conv.id, e)}
                      className="p-1 rounded hover:bg-rose-100 text-slate-400 hover:text-rose-600"
                      title="Delete"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Sidebar Bottom: Quick Memory & RAG Stats */}
        <div className="p-3 border-t border-slate-200 bg-white space-y-2">
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span className="flex items-center gap-1">
              <Brain className="w-3.5 h-3.5 text-indigo-500" />
              Memory Engine
            </span>
            <button
              onClick={() => setShowMemoryModal(true)}
              className="text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer"
            >
              Inspect
            </button>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span className="flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5 text-emerald-500" />
              RAG Ground Truth
            </span>
            <button
              onClick={() => setShowKnowledgeModal(true)}
              className="text-emerald-600 hover:text-emerald-800 font-semibold cursor-pointer"
            >
              Browse
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. MAIN CONVERSATIONAL CHAT AREA */}
      {/* ========================================================= */}
      <div className="flex-1 flex flex-col h-full bg-white overflow-hidden">
        {/* Top Header Bar */}
        <div className="h-14 px-6 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-slate-900 text-sm tracking-tight truncate max-w-md">
                {activeConversation?.title || 'Distributive IQ Copilot'}
              </h2>
              {activeConversation?.is_pinned && (
                <Pin className="w-3.5 h-3.5 text-amber-500 rotate-45" />
              )}
            </div>

            {/* Model Selector Dropdown */}
            <div className="relative">
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="pl-2.5 pr-7 py-1 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 shadow-2xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
              >
                {MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.badge})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowMemoryModal(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer border border-indigo-200/60"
              title="Inspect 7-Tier Persistent Memory"
            >
              <Brain className="w-3.5 h-3.5" />
              <span>Memories</span>
            </button>

            <button
              onClick={() => setShowKnowledgeModal(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer border border-emerald-200/60"
              title="Inspect RAG Documents & SOPs"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Knowledge</span>
            </button>

            <button
              onClick={() => setShowAgentDrawer(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer border border-purple-200/60"
              title="8 Autonomous Agents"
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Agents</span>
            </button>

            <button
              onClick={() => setShowSettingsModal(true)}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              title="Multi-LLM API Settings"
            >
              <Sliders className="w-4 h-4" />
            </button>

            <button
              onClick={() => handleExport('pdf')}
              className="px-2 py-1 text-[11px] font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer"
              title="Download Formatted PDF Conversation Report"
            >
              PDF
            </button>

            <button
              onClick={() => handleExport('csv')}
              className="px-2 py-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors cursor-pointer"
              title="Download CSV Audit Sheet"
            >
              CSV
            </button>

            <button
              onClick={handleSyncToAdminReports}
              className="px-2 py-1 text-[11px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors cursor-pointer"
              title="Archive Report to Admin Dashboard Reports"
            >
              Publish Report
            </button>

            <button
              onClick={() => handleExport('markdown')}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              title="Export Conversation (Markdown)"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Message Viewport */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loadingMessages ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400 space-y-3">
              <RefreshCw className="w-6 h-6 animate-spin text-blue-600" />
              <p className="text-xs font-medium text-slate-500">Loading conversation history & context...</p>
            </div>
          ) : messages.length === 0 && !isStreaming ? (
            <div className="max-w-2xl mx-auto py-16 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shadow-md mx-auto">
                <Sparkles className="w-7 h-7" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-lg">Distributive IQ Intelligence Engine</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                  Persistent conversational intelligence backed by 7-tier memory, live RAG document chunking, web research, and 8 autonomous agents.
                </p>
              </div>

              {/* Starter Prompt Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-4 text-left">
                {[
                  {
                    title: 'Analyze TRK-4587 Stopped Telematics',
                    desc: 'Correlate Lonavala Ghat stopped incident with weather & driver SOP',
                  },
                  {
                    title: 'Audit Cold-Chain Temperature Drift',
                    desc: 'Check TRK-2940 produce shipment against quality SLA compliance',
                  },
                  {
                    title: 'Evaluate Relief Driver Dispatch',
                    desc: 'Run multi-agent feasibility simulation for Surat-Mumbai corridor',
                  },
                  {
                    title: 'Search Highway NH-48 Traffic Conditions',
                    desc: 'Perform live web research on active monsoon bypass advisories',
                  },
                ].map((card, i) => (
                  <div
                    key={i}
                    onClick={() => handleSendMessage(card.title)}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-blue-50/40 hover:border-blue-300 transition-all cursor-pointer group"
                  >
                    <div className="text-xs font-bold text-slate-900 group-hover:text-blue-700 flex items-center justify-between">
                      <span>{card.title}</span>
                      <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">{card.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, index) => {
              const isUser = msg.role === 'user';
              const thoughtsExpanded = expandedThoughts[msg.id] ?? false;

              return (
                <div
                  key={msg.id || index}
                  className={`flex gap-3 max-w-3xl ${isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
                >
                  {/* Avatar */}
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold shadow-xs ${
                      isUser
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-900 text-white'
                    }`}
                  >
                    {isUser ? 'U' : <Sparkles className="w-4 h-4 text-blue-400" />}
                  </div>

                  {/* Message Bubble Body */}
                  <div className={`space-y-2 max-w-[85%] ${isUser ? 'items-end' : 'items-start'}`}>
                    {/* Deep Reasoning / Thought Process Accordion */}
                    {!isUser && msg.thought_process && (
                      <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 overflow-hidden text-xs">
                        <button
                          onClick={() =>
                            setExpandedThoughts((prev) => ({ ...prev, [msg.id]: !thoughtsExpanded }))
                          }
                          className="w-full px-3 py-1.5 flex items-center justify-between text-indigo-700 font-semibold bg-indigo-50/80 hover:bg-indigo-100/60 transition-colors"
                        >
                          <div className="flex items-center gap-1.5">
                            <Brain className="w-3.5 h-3.5 text-indigo-600" />
                            <span>Thought Process & Context Synthesis</span>
                          </div>
                          {thoughtsExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                        {thoughtsExpanded && (
                          <div className="p-3 text-[11px] font-mono text-slate-700 border-t border-indigo-100 bg-white/70 whitespace-pre-wrap leading-relaxed">
                            {msg.thought_process}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Main Content */}
                    <div
                      className={`p-4 rounded-2xl text-xs leading-relaxed ${
                        isUser
                          ? 'bg-blue-600 text-white rounded-tr-xs shadow-sm'
                          : 'bg-slate-50 border border-slate-200/90 text-slate-900 rounded-tl-xs shadow-2xs'
                      }`}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap font-sans">{msg.content}</p>
                      ) : msg.content ? (
                        <MarkdownRenderer content={msg.content} />
                      ) : (
                        <div className="flex items-center gap-2 py-1 text-slate-500 font-mono text-[11px]">
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600 shrink-0" />
                          <span>Synthesizing neural telematics & reasoning...</span>
                        </div>
                      )}
                    </div>

                    {/* Ground Truth Citations */}
                    {!isUser && msg.citations && msg.citations.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap pt-1">
                        <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                          Sources:
                        </span>
                        {msg.citations.map((cite, cIdx) => {
                          const label =
                            typeof cite === 'string'
                              ? cite
                              : cite?.section_title
                              ? `${cite.filename ? cite.filename + ' • ' : ''}${cite.section_title}`
                              : cite?.filename || cite?.title || cite?.url || `Ref #${cIdx + 1}`;
                          return (
                            <span
                              key={cIdx}
                              title={typeof cite === 'object' ? cite?.snippet || label : label}
                              className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono font-medium flex items-center gap-1 max-w-xs truncate"
                            >
                              <BookOpen className="w-3 h-3 text-emerald-600 shrink-0" />
                              <span className="truncate">{label}</span>
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {/* Footer Actions */}
                    {!isUser && msg.content && (
                      <div className="flex items-center gap-2 text-slate-400 text-[11px] pt-1">
                        <button
                          onClick={() => navigator.clipboard.writeText(msg.content)}
                          className="hover:text-slate-600 flex items-center gap-1"
                          title="Copy Answer"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </button>
                        <span>•</span>
                        <button
                          onClick={handleRegenerate}
                          className="hover:text-slate-600 flex items-center gap-1"
                          title="Regenerate"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Regenerate</span>
                        </button>
                        <span>•</span>
                        <span className="font-mono text-[10px]">
                          {msg.model || selectedModel}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Bottom Composer Area */}
        <div className="p-4 border-t border-slate-200 bg-white space-y-2.5">
          {/* Feature Toggles Bar */}
          <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1 text-xs">
            <div className="flex items-center gap-2">
              {/* Web Search Toggle */}
              <button
                onClick={() => setWebSearchEnabled(!webSearchEnabled)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors border cursor-pointer ${
                  webSearchEnabled
                    ? 'bg-blue-50 text-blue-700 border-blue-200 shadow-2xs'
                    : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Globe className={`w-3.5 h-3.5 ${webSearchEnabled ? 'text-blue-600' : 'text-slate-400'}`} />
                <span>Web Search</span>
              </button>

              {/* Deep Reasoning Toggle */}
              <button
                onClick={() => setReasoningEnabled(!reasoningEnabled)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors border cursor-pointer ${
                  reasoningEnabled
                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200 shadow-2xs'
                    : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Brain className={`w-3.5 h-3.5 ${reasoningEnabled ? 'text-indigo-600' : 'text-slate-400'}`} />
                <span>Deep Reasoning</span>
              </button>

              {/* RAG Grounding Toggle */}
              <button
                onClick={() => setRAGEnabled(!ragEnabled)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors border cursor-pointer ${
                  ragEnabled
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 shadow-2xs'
                    : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <BookOpen className={`w-3.5 h-3.5 ${ragEnabled ? 'text-emerald-600' : 'text-slate-400'}`} />
                <span>RAG Knowledge</span>
              </button>
            </div>

            {/* Agent Mode Selector */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-slate-400 font-medium">Mode:</span>
              <select
                value={selectedAgent}
                onChange={(e) => setSelectedAgent(e.target.value)}
                className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none"
              >
                <option value="direct">Direct LLM Response</option>
                <option value="ReasoningAgent">Reasoning Agent</option>
                <option value="ResearchAgent">Research Agent</option>
                <option value="DataAnalysisAgent">Data Analysis Agent</option>
                <option value="DocumentAgent">Document SOP Agent</option>
                <option value="VerificationAgent">Verification Agent</option>
                <option value="ExecutionAgent">Execution Agent</option>
              </select>
            </div>
          </div>

          {/* Input Box & Action Row */}
          <div className="relative rounded-2xl border border-slate-200 bg-slate-50 focus-within:border-blue-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500/20 transition-all shadow-xs">
            <textarea
              ref={textareaRef}
              rows={2}
              placeholder="Ask anything, analyze live telematics, research corridors, or trigger autonomous logistics actions..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              className="w-full p-3.5 bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none resize-none leading-relaxed"
            />

            <div className="px-3.5 pb-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-slate-400">
                <button
                  type="button"
                  onClick={() => setShowKnowledgeModal(true)}
                  className="p-1 hover:text-slate-600 rounded transition-colors cursor-pointer"
                  title="Upload / Index Document"
                >
                  <Paperclip className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => (isListening ? stopListening() : startListening())}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                    isListening
                      ? 'bg-rose-600 text-white border-rose-600 animate-pulse'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-blue-50 hover:text-blue-700'
                  }`}
                  title="Voice Listen (Speak into microphone)"
                >
                  {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5 text-blue-600" />}
                  <span>{isListening ? 'Listening...' : 'Voice Listen'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (isSpeaking) stopSpeaking();
                    else setAutoSpeak(!autoSpeak);
                  }}
                  className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                    autoSpeak || isSpeaking
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                  }`}
                  title="Toggle spoken voice replies"
                >
                  {autoSpeak || isSpeaking ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                  <span>{isSpeaking ? 'Stop Audio' : autoSpeak ? 'Auto-Speak ON' : 'Voice Reply'}</span>
                </button>
                {(speechError || interimText) && (
                  <span className="text-[10px] font-semibold text-blue-700 truncate max-w-[180px]">
                    {interimText ? `"${interimText}"` : speechError}
                  </span>
                )}
              </div>

              {isStreaming ? (
                <button
                  onClick={handleStopStream}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer"
                >
                  <StopCircle className="w-4 h-4" />
                  <span>Stop Stream</span>
                </button>
              ) : (
                <button
                  onClick={() => handleSendMessage()}
                  disabled={!inputText.trim()}
                  className="flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer"
                >
                  <span>Send</span>
                  <Send className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 3. MODALS & SLIDE-OUT DRAWERS */}
      {/* ========================================================= */}
      <MemoryExplorerModal
        isOpen={showMemoryModal}
        onClose={() => setShowMemoryModal(false)}
        userId={userId}
      />

      <KnowledgeBaseModal
        isOpen={showKnowledgeModal}
        onClose={() => setShowKnowledgeModal(false)}
      />

      <ModelSettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
      />

      <AgentActivityDrawer
        isOpen={showAgentDrawer}
        onClose={() => setShowAgentDrawer(false)}
        userId={userId}
      />
    </div>
  );
}

