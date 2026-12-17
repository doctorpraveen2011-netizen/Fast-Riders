/**
 * DISTRIBUTIVE COVERING — VOICE LISTENING (STT) & SPEAKING (TTS) HOOK
 * Powers real-time microphone listening across all AI chatbots and spoken responses
 * matched cleanly to the active LanguageContext locale.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { useLanguage } from '../context/LanguageContext';

function stripMarkdownForSpeech(text = '') {
  return String(text || '')
    .replace(/```[\s\S]*?```/g, ' Code snippet omitted. ')
    .replace(/[#*_`>|]/g, ' ')
    .replace(/\$\$?[^$]+\$\$?/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 600);
}

export function useVoiceAssistant({ onTranscript, overrideLocale = null } = {}) {
  const { languageMeta } = useLanguage();
  const locale = overrideLocale || languageMeta?.speechLocale || 'en-IN';

  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [speechError, setSpeechError] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);

  const recognitionRef = useRef(null);
  const onTranscriptRef = useRef(onTranscript);
  onTranscriptRef.current = onTranscript;

  const isSttSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  const isTtsSupported =
    typeof window !== 'undefined' && typeof window.speechSynthesis !== 'undefined';

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {}
    recognitionRef.current = null;
    setIsListening(false);
    setInterimText('');
  }, []);

  const startListening = useCallback(() => {
    setSpeechError('');
    if (!isSttSupported) {
      setSpeechError('Voice listening requires Chromium/Edge/Chrome Web Speech API.');
      return;
    }
    if (isListening) {
      stopListening();
      return;
    }

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SpeechRec();
    rec.lang = locale;
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      setIsListening(true);
      setInterimText('');
    };

    rec.onresult = (event) => {
      let finalChunk = '';
      let interimChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) {
          finalChunk += transcript;
        } else {
          interimChunk += transcript;
        }
      }
      setInterimText(interimChunk);
      if (finalChunk.trim() && onTranscriptRef.current) {
        onTranscriptRef.current(finalChunk.trim(), true);
      } else if (interimChunk.trim() && onTranscriptRef.current) {
        onTranscriptRef.current(interimChunk.trim(), false);
      }
    };

    rec.onerror = (err) => {
      setSpeechError(
        err?.error === 'not-allowed'
          ? 'Microphone access denied. Allow mic permission in browser settings.'
          : err?.error === 'no-speech'
          ? 'No speech detected. Try speaking closer to your microphone.'
          : `Voice recognition notice: ${err?.error || 'unavailable'}`
      );
      setIsListening(false);
      setInterimText('');
    };

    rec.onend = () => {
      setIsListening(false);
      setInterimText('');
      recognitionRef.current = null;
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      setIsListening(false);
    }
  }, [isSttSupported, isListening, locale, stopListening]);

  const stopSpeaking = useCallback(() => {
    if (!isTtsSupported) return;
    try {
      window.speechSynthesis.cancel();
    } catch {}
    setIsSpeaking(false);
  }, [isTtsSupported]);

  const speakText = useCallback(
    (rawText) => {
      if (!isTtsSupported || !rawText) return;
      const clean = stripMarkdownForSpeech(rawText);
      if (!clean) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(clean);
        utter.lang = locale;
        utter.rate = 1.02;
        utter.onstart = () => setIsSpeaking(true);
        utter.onend = () => setIsSpeaking(false);
        utter.onerror = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utter);
      } catch {
        setIsSpeaking(false);
      }
    },
    [isTtsSupported, locale]
  );

  useEffect(() => {
    return () => {
      stopListening();
      stopSpeaking();
    };
  }, [stopListening, stopSpeaking]);

  return {
    isListening,
    interimText,
    speechError,
    isSttSupported,
    isTtsSupported,
    isSpeaking,
    autoSpeak,
    setAutoSpeak,
    startListening,
    stopListening,
    speakText,
    stopSpeaking,
  };
}
