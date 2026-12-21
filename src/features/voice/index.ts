export {
  DEFAULT_VOICE_LANGUAGE,
  VOICE_DEVICE_UNAVAILABLE_MESSAGE,
  VOICE_LANGUAGES,
  VOICE_UNAVAILABLE_MESSAGE,
  describeSpeechError,
  formatDuration,
  isSpeechRecognitionAvailable,
  type VoiceErrorDescriptor,
  type VoiceLanguageOption,
} from './speech';
export { useVoiceInput, type VoiceInputController, type VoiceStatus } from './useVoiceInput';
export { parseConsultationCommand, parseIntakeCommand, type ConsultationCommand } from './parse/commands';
export {
  parsePatientDictation,
  type PatientDictationResult,
  type VoicePatientFields,
} from './parse/patientFields';
export { wordsToNumbers, lastNumberAfter } from './parse/numbers';