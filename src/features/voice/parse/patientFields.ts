import { parseIntakeCommand } from './commands';
import { lastNumberAfter, wordsToNumbers } from './numbers';

export interface DoctorOption {
  id: number | string;
  name: string;
}

export interface VoicePatientFields {
  name?: string;
  age?: string;
  gender?: 'male' | 'female' | 'other';
  phone?: string;
  email?: string;
  address?: string;
  chiefComplaint?: string;
  doctorId?: number | string;
  doctorName?: string;
  bp?: string;
  temperature?: string;
  sugar?: string;
  weight?: string;
  spo2?: string;
  pulseRate?: string;
}

export interface PatientDictationResult {
  fields: VoicePatientFields;
  flags: Record<string, boolean>;
  clearRequested: boolean;
  saveRequested: boolean;
}

const FIELD_BOUNDARY =
  'उम्र|age|umr|फोन|phone|mobile|मोबाइल|email|ईमेल|address|पता|gender|लिंग|chief|complaint|समस्या|blood|bp|temp|temperature|sugar|weight|wait|spo|oxygen|pulse|doctor|डॉक्टर|assign|consent';

const clean = (value: string) => value.trim().replace(/\s+/g, ' ').replace(/[.,;]+$/, '');

const extractEmail = (text: string): string | undefined => {
  const keyword = text.match(
    /(?:email|ईमेल)\s+(.+?)(?:\s+(?:address|पता|phone|mobile|chief|complaint|blood|bp|temp|sugar|weight|spo|oxygen)\b|$)/i,
  );

  let raw = keyword ? keyword[1] : text;
  let converted = raw
    .replace(/\s+at\s+/gi, '@')
    .replace(/\s+dot\s+/gi, '.')
    .replace(/\s+underscore\s+/gi, '_')
    .replace(/\s+dash\s+/gi, '-')
    .replace(/\s+hyphen\s+/gi, '-');

  if (converted.includes('@')) {
    const at = converted.indexOf('@');
    converted =
      converted.slice(0, at).replace(/\s+/g, '') +
      '@' +
      converted.slice(at + 1).replace(/\s+/g, '');
  } else {
    converted = converted.replace(/\s+/g, '');
  }

  const match = converted.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i);
  return match ? match[1].toLowerCase() : undefined;
};

const matchDoctor = (spoken: string, doctors: DoctorOption[]): DoctorOption | undefined => {
  const needle = spoken.replace(/^dr\.?\s*/i, '').trim().toLowerCase();
  if (!needle) return undefined;

  return doctors.find((doctor) => {
    const name = doctor.name.replace(/^dr\.?\s*/i, '').trim().toLowerCase();
    const parts = name.split(/\s+/).filter((part) => part.length > 2);
    return (
      name.includes(needle) ||
      needle.includes(name) ||
      (parts[0] ? needle.includes(parts[0]) : false) ||
      parts.some((part) => needle.includes(part))
    );
  });
};

/**
 * Ports the receptionist voice grammar from the web client. All extraction is
 * pure; the caller decides whether to merge or replace form values.
 */
export const parsePatientDictation = (
  transcript: string,
  doctors: DoctorOption[] = [],
): PatientDictationResult => {
  const fields: VoicePatientFields = {};
  const flags: Record<string, boolean> = {};
  const normalized = wordsToNumbers(transcript);
  const lower = normalized.toLowerCase();

  if (/\b(?:name|naam|नाम)\b/i.test(lower)) {
    const nameMatch = normalized.match(
      new RegExp(
        `(?:patient\\s+)?(?:name|naam|नाम)\\s+(?:is|hai|है)?\\s*(.+?)(?=\\s+(?:${FIELD_BOUNDARY})\\b|$)`,
        'i',
      ),
    );
    if (nameMatch) {
      const value = clean(nameMatch[1]);
      if (value && !/^(is|hai)$/i.test(value)) {
        fields.name = value;
        flags.name = true;
      }
    }
  }

  if (/\b(?:age|umr|उम्र)\b/i.test(lower) || /\d{1,3}\s*(?:साल|वर्ष|years?|yrs?)\b/i.test(lower)) {
    const keywordFirst = normalized.match(/(?:age|umr|उम्र)\s*(?:is|hai|है)?\s*(\d{1,3})/i);
    const numberFirst = normalized.match(/(\d{1,3})\s*(?:साल|वर्ष|years?|yrs?)/i);
    const value = keywordFirst?.[1] ?? numberFirst?.[1];
    if (value) {
      fields.age = value;
      flags.age = true;
    }
  }

  if (/\b(महिला|female|femail|औरत|woman)\b/.test(lower)) {
    fields.gender = 'female';
    flags.gender = true;
  } else if (/\b(पुरुष|male|mail|mael|आदमी|man)\b/.test(lower)) {
    fields.gender = 'male';
    flags.gender = true;
  } else if (/\b(other|transgender|अन्य)\b/.test(lower)) {
    fields.gender = 'other';
    flags.gender = true;
  }

  if (/(?:फोन|phone|mobile|मोबाइल)/.test(lower)) {
    const phoneMatch =
      normalized.match(/(?:फोन|phone|mobile|मोबाइल)\s+number\s+(?:is\s+)?([\d][\d\s\-+()]*)/i) ||
      normalized.match(/(?:फोन|phone|mobile|मोबाइल)\s+(?:is\s+)?([\d][\d\s\-+()]*)/i);
    if (phoneMatch) {
      const digits = phoneMatch[1].replace(/\D/g, '').slice(0, 10);
      if (digits.length >= 3) {
        fields.phone = digits;
        flags.phone = true;
      }
    }
  }

  if (lower.includes('email') || lower.includes('ईमेल') || lower.includes('@') || lower.includes(' at ')) {
    const email = extractEmail(normalized);
    if (email) {
      fields.email = email;
      flags.email = true;
    }
  }

  if (/\b(?:address|पता)\b/i.test(lower)) {
    const match = normalized.match(
      new RegExp(`(?:address|पता)\\s+(?:is|hai|है)?\\s*(.+?)(?=\\s+(?:${FIELD_BOUNDARY})\\b|$)`, 'i'),
    );
    if (match) {
      const value = clean(match[1]);
      if (value) {
        fields.address = value;
        flags.address = true;
      }
    }
  }

  if (/\b(?:chief complaint|complaint|मुख्य समस्या|समस्या)\b/i.test(lower)) {
    const match = normalized.match(
      new RegExp(
        `(?:chief complaint|complaint|मुख्य समस्या|समस्या)\\s+(?:is|hai|है)?\\s*(.+?)(?=\\s+(?:${FIELD_BOUNDARY})\\b|$)`,
        'i',
      ),
    );
    if (match) {
      const value = clean(match[1]);
      if (value) {
        fields.chiefComplaint = value;
        flags.chiefComplaint = true;
      }
    }
  }

  const doctorTriggers = [
    'doctor assigned',
    'assigned doctor',
    'doctor assign',
    'assign doctor',
    'assigned dr',
    'assign dr',
    'assigned',
    'assign',
    'डॉक्टर',
  ].sort((a, b) => b.length - a.length);

  const trigger = doctorTriggers.find((item) => lower.includes(item));
  if (trigger) {
    const escaped = trigger.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = normalized.match(
      new RegExp(`(?:${escaped})\\s+(?:dr\\.?\\s*)?(.+?)(?=\\s+(?:name|age|gender|phone|email|address|consent)\\b|$)`, 'i'),
    );
    if (match) {
      const spoken = clean(match[1]);
      const doctor = matchDoctor(spoken, doctors);
      if (doctor) {
        fields.doctorId = doctor.id;
        fields.doctorName = doctor.name;
        flags.doctorId = true;
      }
    }
  }

  const bp = lastNumberAfter(normalized, 'blood pressure|bp|रक्तचाप');
  if (bp) {
    fields.bp = bp;
    flags.bp = true;
  }

  const temperature = lastNumberAfter(normalized, 'temperature|temp|तापमान|बुखार');
  if (temperature) {
    fields.temperature = temperature;
    flags.temperature = true;
  }

  const sugar = lastNumberAfter(normalized, 'blood sugar|sugar|शुगर');
  if (sugar) {
    fields.sugar = sugar;
    flags.sugar = true;
  }

  const weight = lastNumberAfter(normalized, 'weight|wait|wet|वज़न|वजन');
  if (weight) {
    fields.weight = weight;
    flags.weight = true;
  }

  const spo2Raw = lastNumberAfter(normalized, 'spo\\s*2|spo2|spo|oxygen|ऑक्सीजन');
  if (spo2Raw) {
    const spo2 = spo2Raw.length === 3 && spo2Raw.startsWith('2') ? spo2Raw.slice(1) : spo2Raw;
    fields.spo2 = spo2;
    flags.spo2 = true;
  }

  const pulse = lastNumberAfter(normalized, 'pulse|heart rate|नाड़ी|धड़कन');
  if (pulse) {
    fields.pulseRate = pulse;
    flags.pulseRate = true;
  }

  const command = parseIntakeCommand(transcript);

  return {
    fields,
    flags,
    clearRequested: command === 'clear',
    saveRequested: command === 'save',
  };
};

/** Fills only empty values, so a clinician's manual edits are never overwritten. */
export const mergeEmptyFields = <T extends Record<string, unknown>>(
  current: T,
  incoming: Partial<T>,
): { next: T; filled: string[] } => {
  const next = { ...current };
  const filled: string[] = [];

  (Object.keys(incoming) as Array<keyof T>).forEach((key) => {
    const value = incoming[key];
    const existing = current[key];
    const isEmpty =
      existing === undefined ||
      existing === null ||
      existing === '' ||
      existing === false;
    if (isEmpty && value !== undefined && value !== null && value !== '') {
      next[key] = value as T[keyof T];
      filled.push(String(key));
    }
  });

  return { next, filled };
};