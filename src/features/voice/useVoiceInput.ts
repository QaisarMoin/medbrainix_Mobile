import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking } from 'react-native';
import type {
  ExpoSpeechRecognitionErrorEvent,
  ExpoSpeechRecognitionResultEvent,
} from 'expo-speech-recognition';

import { acquireMicrophone } from './micRegistry';
import {
  DEFAULT_VOICE_LANGUAGE,
  abortSpeechSession,
  describeSpeechError,
  getSpeechModule,
  isSpeechRecognitionAvailable,
  normalizeVolume,
  startSpeechSession,
  stopSpeechSession,
  subscribeToSpeech,
  type VoiceErrorDescriptor,
} from './speech';

export type VoiceStatus = 'idle' | 'requesting' | 'listening' | 'stopping' | 'error';
export type VoicePermission = 'unknown' | 'granted' | 'denied' | 'blocked';

export interface UseVoiceInputOptions {
  language?: string;
  contextualStrings?: string[];
  maxDurationMs?: number;
  onFinalText?: (text: string) => void;
}

const DEFAULT_MAX_DURATION_MS = 5 * 60_000;
const MAX_RESTARTS = 120;

const composeTranscript = (committed: string, interim: string): string => {
  const base = committed.trim();
  const extra = interim.trim();
  if (!extra) return base;
  if (!base) return extra;
  if (base.endsWith(extra)) return base;
  if (extra.startsWith(base)) return extra;
  return `${base} ${extra}`;
};

export const useVoiceInput = ({
  language: initialLanguage = DEFAULT_VOICE_LANGUAGE,
  contextualStrings,
  maxDurationMs = DEFAULT_MAX_DURATION_MS,
  onFinalText,
}: UseVoiceInputOptions = {}) => {
  const [status, setStatus] = useState<VoiceStatus>('idle');
  const [permission, setPermission] = useState<VoicePermission>('unknown');
  const [committed, setCommitted] = useState('');
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<VoiceErrorDescriptor | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [volume, setVolume] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const [language, setLanguageState] = useState(initialLanguage);
  const [available, setAvailable] = useState(() => isSpeechRecognitionAvailable());

  const mountedRef = useRef(true);
  const statusRef = useRef<VoiceStatus>('idle');
  const wantListeningRef = useRef(false);
  const startingRef = useRef(false);
  const languageRef = useRef(initialLanguage);
  const contextualRef = useRef(contextualStrings);
  const onFinalRef = useRef(onFinalText);
  const maxDurationRef = useRef(maxDurationMs);
  const committedRef = useRef('');
  const interimRef = useRef('');
  const lastFinalRef = useRef('');
  const startedAtRef = useRef(0);
  const restartCountRef = useRef(0);
  const releaseMicRef = useRef<(() => void) | null>(null);
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const durationTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    contextualRef.current = contextualStrings;
  }, [contextualStrings]);

  useEffect(() => {
    onFinalRef.current = onFinalText;
  }, [onFinalText]);

  useEffect(() => {
    maxDurationRef.current = maxDurationMs;
  }, [maxDurationMs]);

  const updateStatus = useCallback((next: VoiceStatus) => {
    statusRef.current = next;
    if (mountedRef.current) setStatus(next);
  }, []);

  const commitText = useCallback((value: string) => {
    committedRef.current = value;
    if (mountedRef.current) setCommitted(value);
  }, []);

  const updateInterim = useCallback((value: string) => {
    interimRef.current = value;
    if (mountedRef.current) setInterim(value);
  }, []);

  const clearTimer = (timer: { current: ReturnType<typeof setTimeout> | null }) => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  };

  const stopDurationTimer = () => {
    if (durationTimerRef.current) {
      clearInterval(durationTimerRef.current);
      durationTimerRef.current = null;
    }
  };

  const completeSession = useCallback(() => {
    wantListeningRef.current = false;
    clearTimer(restartTimerRef);
    clearTimer(fallbackTimerRef);
    stopDurationTimer();
    setVolume(0);
    releaseMicRef.current?.();
    releaseMicRef.current = null;
    updateStatus('idle');
  }, [updateStatus]);

  const appendFinal = useCallback(
    (rawText: string) => {
      const text = rawText.trim();
      if (!text) return;
      if (lastFinalRef.current === text) return;
      lastFinalRef.current = text;

      const current = committedRef.current.trim();
      let next: string;
      if (!current) {
        next = text;
      } else if (current.endsWith(text)) {
        return;
      } else if (text.startsWith(current)) {
        // Some recognizers resend the full cumulative transcript on each final.
        next = text;
      } else {
        next = `${current} ${text}`;
      }

      commitText(next);
      onFinalRef.current?.(next);
    },
    [commitText],
  );

  const finalizeInterim = useCallback(
    (keepText = true) => {
      const text = interimRef.current.trim();
      updateInterim('');
      if (keepText && text) {
        appendFinal(text);
      }
    },
    [appendFinal, updateInterim],
  );

  const startInternalRef = useRef<(options?: { resume?: boolean; force?: boolean }) => Promise<void>>(
    async () => {},
  );

  const scheduleRestart = useCallback(
    (delay = 300) => {
      if (!wantListeningRef.current || !mountedRef.current) return;
      if (restartCountRef.current >= MAX_RESTARTS) {
        finalizeInterim(true);
        completeSession();
        setNotice('Voice input stopped after a long session. Tap the microphone to continue.');
        return;
      }
      restartCountRef.current += 1;
      clearTimer(restartTimerRef);
      restartTimerRef.current = setTimeout(() => {
        if (!wantListeningRef.current || !mountedRef.current) return;
        try {
          startSpeechSession(languageRef.current, contextualRef.current);
        } catch {
          finalizeInterim(true);
          completeSession();
          setError(describeSpeechError('service-not-allowed'));
        }
      }, delay);
    },
    [completeSession, finalizeInterim],
  );

  const startInternal = useCallback(
    async (options?: { resume?: boolean; force?: boolean }) => {
      if (!mountedRef.current) return;
      if (startingRef.current) return;
      if (
        !options?.force &&
        (statusRef.current === 'listening' || statusRef.current === 'requesting')
      ) {
        return;
      }

      const speech = getSpeechModule();
      if (!speech) {
        setAvailable(false);
        setPermission('unknown');
        setError({
          code: 'module-missing',
          message:
            'Voice input needs the MedBrainix development build. It is not available in Expo Go.',
          canOpenSettings: false,
          retryable: false,
        });
        updateStatus('error');
        return;
      }

      let recognitionAvailable = false;
      try {
        recognitionAvailable = speech.isRecognitionAvailable();
      } catch {
        recognitionAvailable = false;
      }
      if (!recognitionAvailable) {
        setAvailable(false);
        setError({
          code: 'service-not-allowed',
          message:
            'Speech recognition is not available on this device. Check that Siri or Google speech services are enabled, then try again.',
          canOpenSettings: true,
          retryable: true,
        });
        updateStatus('error');
        return;
      }
      setAvailable(true);

      startingRef.current = true;
      try {
        if (!options?.resume) {
          updateStatus('requesting');
          setError(null);
          setNotice(null);

          let granted = false;
          let canAskAgain = true;
          try {
            const current = await speech.getPermissionsAsync();
            granted = current.granted;
            canAskAgain = current.canAskAgain !== false;

            if (!granted && canAskAgain) {
              const requested = await speech.requestPermissionsAsync();
              granted = requested.granted;
              canAskAgain = requested.canAskAgain !== false;
            }
          } catch {
            granted = false;
            canAskAgain = true;
          }

          if (!mountedRef.current) return;

          if (!granted) {
            setPermission(canAskAgain ? 'denied' : 'blocked');
            setError(describeSpeechError('not-allowed'));
            updateStatus('error');
            return;
          }
          setPermission('granted');
        }

        clearTimer(fallbackTimerRef);
        clearTimer(restartTimerRef);
        lastFinalRef.current = '';
        startedAtRef.current = Date.now();
        setDurationMs(0);
        setVolume(0);

        releaseMicRef.current?.();
        releaseMicRef.current = acquireMicrophone(() => {
          finalizeInterim(true);
          abortSpeechSession();
          completeSession();
          setNotice('Voice input moved to another field.');
        });

        wantListeningRef.current = true;
        updateStatus('listening');
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

        startSpeechSession(languageRef.current, contextualRef.current);
      } catch {
        wantListeningRef.current = false;
        finalizeInterim(true);
        completeSession();
        setError(describeSpeechError('unknown'));
        updateStatus('error');
      } finally {
        startingRef.current = false;
      }
    },
    [completeSession, finalizeInterim, updateStatus],
  );

  useEffect(() => {
    startInternalRef.current = startInternal;
  }, [startInternal]);

  const start = useCallback(() => {
    if (statusRef.current === 'stopping') {
      abortSpeechSession();
      updateStatus('idle');
    }
    restartCountRef.current = 0;
    setNotice(null);
    setError(null);
    void startInternal({ force: true });
  }, [startInternal, updateStatus]);

  const stop = useCallback(() => {
    if (statusRef.current !== 'listening' && statusRef.current !== 'requesting') {
      if (statusRef.current === 'error') {
        finalizeInterim(true);
        completeSession();
      }
      return;
    }
    wantListeningRef.current = false;
    updateStatus('stopping');
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    stopSpeechSession();
    clearTimer(fallbackTimerRef);
    fallbackTimerRef.current = setTimeout(() => {
      finalizeInterim(true);
      completeSession();
    }, 1600);
  }, [completeSession, finalizeInterim, updateStatus]);

  const cancel = useCallback(() => {
    wantListeningRef.current = false;
    clearTimer(restartTimerRef);
    clearTimer(fallbackTimerRef);
    abortSpeechSession();
    updateInterim('');
    completeSession();
  }, [completeSession, updateInterim]);

  const clear = useCallback(() => {
    cancel();
    lastFinalRef.current = '';
    commitText('');
    setError(null);
    setNotice(null);
    setDurationMs(0);
    updateStatus('idle');
  }, [cancel, commitText, updateStatus]);

  const setText = useCallback(
    (text: string) => {
      lastFinalRef.current = '';
      commitText(text);
      updateInterim('');
    },
    [commitText, updateInterim],
  );

  const appendText = useCallback(
    (text: string) => {
      lastFinalRef.current = '';
      appendFinal(text);
    },
    [appendFinal],
  );

  const setLanguage = useCallback(
    (next: string) => {
      if (next === languageRef.current) return;
      languageRef.current = next;
      setLanguageState(next);
      setNotice(null);

      if (statusRef.current === 'listening' || statusRef.current === 'requesting') {
        wantListeningRef.current = false;
        clearTimer(restartTimerRef);
        abortSpeechSession();
        finalizeInterim(true);
        updateStatus('requesting');
        restartTimerRef.current = setTimeout(() => {
          if (!mountedRef.current) return;
          restartCountRef.current = 0;
          void startInternalRef.current({ resume: true, force: true });
        }, 320);
      }
    },
    [finalizeInterim, updateStatus],
  );

  const openSettings = useCallback(() => {
    void Linking.openSettings().catch(() => {});
  }, []);

  const dismissError = useCallback(() => {
    setError(null);
    if (statusRef.current === 'error') updateStatus('idle');
  }, [updateStatus]);

  const handleResult = useCallback(
    (event: ExpoSpeechRecognitionResultEvent) => {
      if (!mountedRef.current) return;
      const text = event.results?.[0]?.transcript ?? '';
      if (!text.trim()) return;

      if (event.isFinal) {
        restartCountRef.current = 0;
        setNotice(null);
        updateInterim('');
        appendFinal(text);
      } else {
        updateInterim(text);
      }
    },
    [appendFinal, updateInterim],
  );

  const handleError = useCallback(
    (event: ExpoSpeechRecognitionErrorEvent) => {
      if (!mountedRef.current) return;
      const code = event.error;

      if (code === 'aborted') {
        if (!wantListeningRef.current) {
          finalizeInterim(true);
          completeSession();
        }
        return;
      }

      if (code === 'no-speech' || code === 'speech-timeout') {
        if (wantListeningRef.current) {
          setNotice('Still listening — speak when you are ready.');
          scheduleRestart(400);
          return;
        }
        finalizeInterim(true);
        completeSession();
        return;
      }

      if (code === 'busy' && wantListeningRef.current) {
        scheduleRestart(700);
        return;
      }

      wantListeningRef.current = false;
      finalizeInterim(true);
      completeSession();
      if (code === 'not-allowed') {
        setPermission('blocked');
      }
      setError(describeSpeechError(code));
      updateStatus('error');
    },
    [completeSession, finalizeInterim, scheduleRestart, updateStatus],
  );

  const handleStart = useCallback(() => {
    clearTimer(fallbackTimerRef);
    clearTimer(restartTimerRef);
    updateStatus('listening');
  }, [updateStatus]);

  const handleEnd = useCallback(() => {
    if (!mountedRef.current) return;
    if (wantListeningRef.current) {
      scheduleRestart(350);
      return;
    }
    finalizeInterim(true);
    completeSession();
    updateStatus('idle');
  }, [completeSession, finalizeInterim, scheduleRestart, updateStatus]);

  const handleVolume = useCallback((value: number) => {
    setVolume(normalizeVolume(value));
  }, []);

  useEffect(() => {
    return subscribeToSpeech({
      onResult: handleResult,
      onError: handleError,
      onStart: handleStart,
      onEnd: handleEnd,
      onSpeechStart: () => {},
      onSpeechEnd: () => {},
      onVolumeChange: handleVolume,
    });
  }, [handleEnd, handleError, handleResult, handleStart, handleVolume]);

  useEffect(() => {
    if (status === 'listening' || status === 'requesting' || status === 'stopping') {
      durationTimerRef.current = setInterval(() => {
        if (!startedAtRef.current) return;
        const elapsed = Date.now() - startedAtRef.current;
        setDurationMs(elapsed);
        if (elapsed >= maxDurationRef.current && wantListeningRef.current) {
          wantListeningRef.current = false;
          setNotice('Maximum recording length reached. Review your text, then continue if needed.');
          stopSpeechSession();
          finalizeInterim(true);
          completeSession();
        }
      }, 500);
      return () => {
        stopDurationTimer();
      };
    }
    stopDurationTimer();
    return undefined;
  }, [status, completeSession, finalizeInterim]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState !== 'active' && wantListeningRef.current) {
        wantListeningRef.current = false;
        stopSpeechSession();
        finalizeInterim(true);
        completeSession();
        setNotice('Recording paused because the app went to the background. Your text is safe.');
      }
    });
    return () => subscription.remove();
  }, [completeSession, finalizeInterim]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      wantListeningRef.current = false;
      clearTimer(restartTimerRef);
      clearTimer(fallbackTimerRef);
      stopDurationTimer();
      abortSpeechSession();
      releaseMicRef.current?.();
      releaseMicRef.current = null;
    };
  }, []);

  const transcript = composeTranscript(committed, interim);

  return {
    status,
    isListening: status === 'listening',
    isActive: status === 'listening' || status === 'requesting',
    isAvailable: available,
    permission,
    transcript,
    committedText: committed,
    interimText: interim,
    error,
    notice,
    volume,
    durationMs,
    language,
    start,
    stop,
    cancel,
    clear,
    setText,
    appendText,
    setLanguage,
    openSettings,
    dismissError,
  };
};

export type VoiceInputController = ReturnType<typeof useVoiceInput>;