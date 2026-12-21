import type {
  ExpoSpeechRecognitionErrorCode,
  ExpoSpeechRecognitionErrorEvent,
  ExpoSpeechRecognitionOptions,
  ExpoSpeechRecognitionResultEvent,
} from 'expo-speech-recognition';

type SpeechModule = typeof import('expo-speech-recognition')['ExpoSpeechRecognitionModule'];

let cachedModule: SpeechModule | null | undefined;

/**
 * Loads the native module lazily so the app still boots in Expo Go, where the
 * module is absent. Importing the package at module scope would throw there.
 */
export const getSpeechModule = (): SpeechModule | null => {
  if (cachedModule !== undefined) return cachedModule;
  try {
    const speech = require('expo-speech-recognition') as typeof import('expo-speech-recognition');
    cachedModule = speech.ExpoSpeechRecognitionModule ?? null;
  } catch {
    cachedModule = null;
  }
  return cachedModule;
};

export const isSpeechModuleAvailable = () => getSpeechModule() !== null;

export const isSpeechRecognitionAvailable = (): boolean => {
  const speech = getSpeechModule();
  if (!speech) return false;
  try {
    return speech.isRecognitionAvailable();
  } catch {
    return false;
  }
};

export const VOICE_UNAVAILABLE_MESSAGE =
  'Voice input needs the MedBrainix development build. It is not available in Expo Go.';

export const VOICE_DEVICE_UNAVAILABLE_MESSAGE =
  'Speech recognition is not available on this device. Check that Siri or Google speech services are enabled, then try again.';

export interface VoiceLanguageOption {
  label: string;
  value: string;
  hint: string;
}

export const VOICE_LANGUAGES: VoiceLanguageOption[] = [
  { label: 'English (IN)', value: 'en-IN', hint: 'Indian English' },
  { label: 'हिंदी', value: 'hi-IN', hint: 'Hindi' },
  { label: 'English (US)', value: 'en-US', hint: 'US English' },
];

export const DEFAULT_VOICE_LANGUAGE = 'en-IN';

const buildOptions = (language: string, contextualStrings?: string[]): ExpoSpeechRecognitionOptions => ({
  lang: language,
  interimResults: true,
  continuous: true,
  maxAlternatives: 1,
  addsPunctuation: true,
  contextualStrings: contextualStrings?.length ? contextualStrings.slice(0, 60) : undefined,
  androidIntentOptions: {
    // Keep short clinical dictation pauses from ending the session on older Android.
    EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: 4000,
    EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS: 2500,
    EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS: 2000,
  },
});

export type SpeechStatusEvent = { kind: 'start' | 'end' | 'speechstart' | 'speechend' };

export interface SpeechEventHandlers {
  onResult: (event: ExpoSpeechRecognitionResultEvent) => void;
  onError: (event: ExpoSpeechRecognitionErrorEvent) => void;
  onStart: () => void;
  onEnd: () => void;
  onSpeechStart: () => void;
  onSpeechEnd: () => void;
  onVolumeChange: (value: number) => void;
}

export const startSpeechSession = (
  language: string,
  contextualStrings?: string[],
): void => {
  const speech = getSpeechModule();
  if (!speech) throw new Error('speech-module-unavailable');
  speech.start(buildOptions(language, contextualStrings));
};

export const stopSpeechSession = (): void => {
  try {
    getSpeechModule()?.stop();
  } catch {
    // The recognizer may already be inactive.
  }
};

export const abortSpeechSession = (): void => {
  try {
    getSpeechModule()?.abort();
  } catch {
    // The recognizer may already be inactive.
  }
};

export const subscribeToSpeech = (handlers: SpeechEventHandlers): (() => void) => {
  const speech = getSpeechModule();
  if (!speech) return () => {};

  const subscriptions = [
    speech.addListener('result', handlers.onResult),
    speech.addListener('error', handlers.onError),
    speech.addListener('start', handlers.onStart),
    speech.addListener('end', handlers.onEnd),
    speech.addListener('speechstart', handlers.onSpeechStart),
    speech.addListener('speechend', handlers.onSpeechEnd),
    speech.addListener('volumechange', (event) => handlers.onVolumeChange(event.value)),
  ];

  return () => {
    subscriptions.forEach((subscription) => {
      try {
        subscription.remove();
      } catch {
        // Listener may already have been detached by the native module.
      }
    });
  };
};

export interface VoiceErrorDescriptor {
  code: ExpoSpeechRecognitionErrorCode | string;
  message: string;
  canOpenSettings: boolean;
  retryable: boolean;
}

export const describeSpeechError = (
  code: ExpoSpeechRecognitionErrorCode | string,
): VoiceErrorDescriptor => {
  switch (code) {
    case 'not-allowed':
      return {
        code,
        message:
          'Microphone or speech recognition permission was denied. Enable both in your device settings, then try again.',
        canOpenSettings: true,
        retryable: true,
      };
    case 'service-not-allowed':
      return {
        code,
        message:
          'Your device’s speech service is unavailable. Check that Siri or Google speech services are enabled.',
        canOpenSettings: true,
        retryable: true,
      };
    case 'language-not-supported':
      return {
        code,
        message:
          'This language is not supported by your device’s speech recognizer. Try English (US) or install the language pack.',
        canOpenSettings: true,
        retryable: true,
      };
    case 'network':
      return {
        code,
        message:
          'Speech recognition needs a network connection. Check your internet and try again. Your text is safe.',
        canOpenSettings: false,
        retryable: true,
      };
    case 'audio-capture':
      return {
        code,
        message:
          'The microphone is unavailable. Close other apps that may be using it, then try again.',
        canOpenSettings: false,
        retryable: true,
      };
    case 'interrupted':
      return {
        code,
        message:
          'Recording was interrupted by a call or another app. Your text is safe — tap the microphone to continue.',
        canOpenSettings: false,
        retryable: true,
      };
    case 'no-speech':
      return {
        code,
        message: 'No speech was detected. Tap the microphone and try again.',
        canOpenSettings: false,
        retryable: true,
      };
    case 'speech-timeout':
      return {
        code,
        message: 'No speech was detected for a while. Tap the microphone to continue.',
        canOpenSettings: false,
        retryable: true,
      };
    case 'busy':
      return {
        code,
        message: 'The speech recognizer is busy. Please try again in a moment.',
        canOpenSettings: false,
        retryable: true,
      };
    case 'too-many-requests':
      return {
        code,
        message: 'Too many voice requests. Wait a few seconds, then try again.',
        canOpenSettings: false,
        retryable: true,
      };
    case 'aborted':
      return {
        code,
        message: 'Recording was cancelled.',
        canOpenSettings: false,
        retryable: true,
      };
    default:
      return {
        code,
        message:
          'Speech recognition hit an unexpected error. Your text is safe — you can edit it or try again.',
        canOpenSettings: false,
        retryable: true,
      };
  }
};

export const formatDuration = (milliseconds: number): string => {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
};

export const normalizeVolume = (value: number): number => {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, (value + 2) / 12));
};