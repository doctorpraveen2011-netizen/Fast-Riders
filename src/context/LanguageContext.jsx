/**
 * DISTRIBUTIVE COVERING — GLOBAL REAL-TIME TRANSLATION CONTEXT
 * Translates all portals (Admin, Distributive Covering Worker, Customer & Auth) in real time
 * using WeakMap original-text preservation, instant local glossary, and cached backend /api/translate.
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { UI_LANGUAGES, translatePhraseLocal } from '../services/translationDictionary';
import { subscribeRealtimeEvent } from '../services/realtimeEventBus';

const LanguageContext = createContext({
  language: 'en',
  languageMeta: UI_LANGUAGES[0],
  setLanguage: () => {},
  languages: UI_LANGUAGES,
  t: (text) => text,
});

// WeakMap preserves the exact original English text of every DOM Text node
const ORIGINAL_TEXT_MAP = new WeakMap();
// Session translation cache: `${lang}::${originalTrimmed}` -> translated string
const REMOTE_CACHE = new Map();

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE', 'TEXTAREA', 'INPUT', 'SVG']);

function shouldTranslateTextNode(node) {
  if (!node || node.nodeType !== 3) return false;
  const parent = node.parentElement;
  if (!parent) return false;
  if (SKIP_TAGS.has(parent.tagName)) return false;
  if (parent.closest?.('.no-translate, .font-mono, code, pre, svg')) return false;

  const original = ORIGINAL_TEXT_MAP.get(node) ?? node.nodeValue ?? '';
  const trimmed = original.trim();
  if (!trimmed || trimmed.length < 2 || trimmed.length > 140) return false;
  // Skip pure numbers, timestamps, IDs like TRK-4587, #ORD-7842, URLs, emails
  if (/^(https?:\/\/|[\w.+-]+@[\w-]+\.[\w.-]+|[#\d.,:%+\-/$₹°A-Z0-9_•|]+)$/i.test(trimmed)) {
    return false;
  }
  if (!/[a-zA-Z]{2,}/.test(trimmed)) return false;
  return true;
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    try {
      const saved = typeof window !== 'undefined' ? window.localStorage?.getItem('dc_language') : 'en';
      return UI_LANGUAGES.some((l) => l.code === saved) ? saved : 'en';
    } catch {
      return 'en';
    }
  });

  const pendingQueueRef = useRef(new Map()); // text -> Set<TextNode>
  const batchTimerRef = useRef(null);
  const langRef = useRef(language);
  langRef.current = language;

  const languageMeta = UI_LANGUAGES.find((l) => l.code === language) || UI_LANGUAGES[0];

  const setLanguage = useCallback((nextLang) => {
    const clean = UI_LANGUAGES.some((l) => l.code === nextLang) ? nextLang : 'en';
    setLanguageState(clean);
    try {
      window.localStorage?.setItem('dc_language', clean);
    } catch {}
    fetch('/api/language/preference', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language: clean }),
    }).catch(() => {});
  }, []);

  // Listen to backend SSE language broadcast so multiple open tabs stay synced if desired
  useEffect(() => {
    return subscribeRealtimeEvent('LANGUAGE_CHANGED', (payload) => {
      const next = payload?.data?.language;
      if (next && UI_LANGUAGES.some((l) => l.code === next) && next !== langRef.current) {
        setLanguageState(next);
      }
    });
  }, []);

  const flushRemoteBatch = useCallback(async (targetLang) => {
    if (pendingQueueRef.current.size === 0 || targetLang === 'en') return;
    const entries = Array.from(pendingQueueRef.current.entries());
    pendingQueueRef.current.clear();

    const texts = entries.map(([txt]) => txt).slice(0, 40);
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texts, targetLang }),
      });
      if (!res.ok) return;
      const data = await res.json();
      const map = data?.translations || {};
      if (langRef.current !== targetLang) return;

      entries.forEach(([src, nodeSet]) => {
        const translated = map[src];
        if (translated && translated !== src) {
          REMOTE_CACHE.set(`${targetLang}::${src}`, translated);
          nodeSet.forEach((tn) => {
            if (tn.isConnected && ORIGINAL_TEXT_MAP.get(tn)?.trim() === src) {
              const origFull = ORIGINAL_TEXT_MAP.get(tn);
              tn.nodeValue = origFull.replace(src, translated);
            }
          });
        }
      });
    } catch {
      // ignore transient offline
    }
  }, []);

  const applyTranslationToNode = useCallback(
    (node, targetLang) => {
      if (!node || node.nodeType !== 3) return;
      if (!ORIGINAL_TEXT_MAP.has(node)) {
        ORIGINAL_TEXT_MAP.set(node, node.nodeValue);
      }
      const original = ORIGINAL_TEXT_MAP.get(node) ?? '';

      if (targetLang === 'en') {
        if (node.nodeValue !== original) {
          node.nodeValue = original;
        }
        return;
      }

      if (!shouldTranslateTextNode(node)) return;
      const trimmed = original.trim();

      // 1. Instant local glossary match (0ms)
      const localMatch = translatePhraseLocal(original, targetLang);
      if (localMatch && localMatch !== original) {
        if (node.nodeValue !== localMatch) node.nodeValue = localMatch;
        return;
      }

      // 2. Cached remote translation
      const cached = REMOTE_CACHE.get(`${targetLang}::${trimmed}`);
      if (cached) {
        const nextVal = original.replace(trimmed, cached);
        if (node.nodeValue !== nextVal) node.nodeValue = nextVal;
        return;
      }

      // 3. Queue short clean UI text for backend batch translation
      if (!pendingQueueRef.current.has(trimmed)) {
        pendingQueueRef.current.set(trimmed, new Set());
      }
      pendingQueueRef.current.get(trimmed).add(node);
      if (batchTimerRef.current) clearTimeout(batchTimerRef.current);
      batchTimerRef.current = setTimeout(() => flushRemoteBatch(targetLang), 180);
    },
    [flushRemoteBatch]
  );

  const walkAndTranslate = useCallback(
    (rootEl, targetLang) => {
      if (!rootEl || typeof document === 'undefined') return;
      const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, null);
      let cur;
      while ((cur = walker.nextNode())) {
        applyTranslationToNode(cur, targetLang);
      }
    },
    [applyTranslationToNode]
  );

  // Real-time MutationObserver translates entire application including SSE updates & modals
  useEffect(() => {
    if (typeof document === 'undefined') return;
    walkAndTranslate(document.body, language);

    const observer = new MutationObserver((mutations) => {
      const targetLang = langRef.current;
      for (const m of mutations) {
        if (m.type === 'characterData' && m.target?.nodeType === 3) {
          // If React updated text content while in non-English, refresh original baseline if text looks English
          const nv = m.target.nodeValue || '';
          const prevOrig = ORIGINAL_TEXT_MAP.get(m.target);
          if (prevOrig && nv !== prevOrig && /^[A-Za-z0-9\s.,!?:\-/()&+#•→←]+$/.test(nv.trim())) {
            ORIGINAL_TEXT_MAP.set(m.target, nv);
          }
          if (targetLang !== 'en') applyTranslationToNode(m.target, targetLang);
        } else if (m.type === 'childList') {
          m.addedNodes.forEach((added) => {
            if (added.nodeType === 3) {
              applyTranslationToNode(added, targetLang);
            } else if (added.nodeType === 1) {
              walkAndTranslate(added, targetLang);
            }
          });
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => {
      observer.disconnect();
      if (batchTimerRef.current) clearTimeout(batchTimerRef.current);
    };
  }, [language, applyTranslationToNode, walkAndTranslate]);

  const t = useCallback(
    (text) => {
      if (language === 'en' || !text) return text;
      const local = translatePhraseLocal(text, language);
      if (local) return local;
      return REMOTE_CACHE.get(`${language}::${String(text).trim()}`) || text;
    },
    [language]
  );

  return (
    <LanguageContext.Provider
      value={{
        language,
        languageMeta,
        setLanguage,
        languages: UI_LANGUAGES,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
