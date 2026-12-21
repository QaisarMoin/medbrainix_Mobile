import { aiApi } from '@/api/endpoints/ai';
import type {
  AiAnalysis,
  DoctorAdviceItem,
  FoodRelation,
  Medication,
  TestRecommendation,
  Timing,
} from '@/types/models';

const START_TRIGGERS = ['hey maddy', 'start maddy', 'start'];
const END_TRIGGERS = ['stop maddy', 'stop'];

const VALID_TIMINGS: Timing[] = ['morning', 'afternoon', 'evening', 'night'];

/** Trims dictation between the last start trigger and the first stop trigger (web parity). */
export const extractTriggeredText = (text: string): string => {
  if (!text) return '';
  const lower = text.toLowerCase();

  let startIndex = -1;
  let startTrigger = '';
  for (const trigger of START_TRIGGERS) {
    const index = lower.lastIndexOf(trigger);
    if (index > startIndex) {
      startIndex = index;
      startTrigger = trigger;
    }
  }
  if (startIndex === -1) {
    startIndex = 0;
    startTrigger = '';
  }

  const contentStart = startIndex + startTrigger.length;
  let endIndex = Number.POSITIVE_INFINITY;
  for (const trigger of END_TRIGGERS) {
    const index = lower.indexOf(trigger, contentStart);
    if (index !== -1 && index < endIndex) endIndex = index;
  }

  return text.substring(contentStart, endIndex === Number.POSITIVE_INFINITY ? text.length : endIndex).trim();
};

const NAME_STOP_WORDS = new Set(['mrs', 'miss', 'doctor', 'clinic', 'hospital']);

/** HIPAA: strips names, phones, emails, dates and identifiers before AI transmission. */
export const redactPII = (
  text: string,
  context: { patientName?: string; doctorName?: string; clinicName?: string } = {},
): string => {
  if (!text) return '';
  let output = text;

  const names = [context.patientName, context.doctorName, context.clinicName].filter(
    (name): name is string => Boolean(name && name.length > 2),
  );

  const parts = new Set<string>();
  names.forEach((name) => {
    parts.add(name.trim());
    name.split(/[\s,.-]+/).forEach((part) => {
      if (part.length > 2 && !NAME_STOP_WORDS.has(part.toLowerCase())) {
        parts.add(part.trim());
      }
    });
  });

  Array.from(parts)
    .sort((a, b) => b.length - a.length)
    .forEach((name) => {
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      output = output.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), '[NAME]');
    });

  output = output
    .replace(/(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}|\b\d{10}\b/g, '[PHONE]')
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[EMAIL]')
    .replace(/\b(\d{1,4}[/-]\d{1,2}[/-]\d{1,4})\b/g, '[DATE]')
    .replace(
      /\b(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec)\b/gi,
      '[DATE]',
    )
    .replace(/\b\d{4}[-\s]?\d{4}[-\s]?\d{4}\b|\b[A-Z]{5}\d{4}[A-Z]{1}\b/g, '[ID]');

  return output;
};

const toTiming = (raw: unknown): Timing[] => {
  if (!raw) return ['morning'];
  if (Array.isArray(raw)) {
    const result = raw
      .map((value) => String(value).toLowerCase().trim())
      .filter((value): value is Timing => VALID_TIMINGS.includes(value as Timing));
    return result.length ? result : ['morning'];
  }
  if (typeof raw === 'string') {
    const lower = raw.toLowerCase();
    const result = VALID_TIMINGS.filter((timing) => lower.includes(timing));
    return result.length ? result : ['morning'];
  }
  if (typeof raw === 'object') {
    const result = VALID_TIMINGS.filter(
      (timing) => (raw as Record<string, unknown>)[timing],
    );
    return result.length ? result : ['morning'];
  }
  return ['morning'];
};

const toFoodRelation = (raw: unknown): FoodRelation => {
  const valid: FoodRelation[] = ['beforeFood', 'afterFood', 'withFood', 'noRelation'];
  if (typeof raw === 'string' && valid.includes(raw as FoodRelation)) return raw as FoodRelation;
  const text = typeof raw === 'string' ? raw.toLowerCase() : '';
  if (text.includes('before')) return 'beforeFood';
  if (text.includes('with')) return 'withFood';
  if (text.includes('no relation')) return 'noRelation';
  return 'afterFood';
};

const categorizeTest = (name: string) => {
  const lower = name.toLowerCase();
  if (/(blood|cbc|lipid|liver|kidney|sugar|thyroid|hba1c)/.test(lower)) return 'blood';
  if (/(x-ray|ct|mri|ultrasound|pet|mammogram)/.test(lower)) return 'imaging';
  if (/(urine|stool|swab|culture|sputum|csf)/.test(lower)) return 'laboratory';
  if (/(ecg|echo|stress|holter|tmt)/.test(lower)) return 'cardiac';
  return 'other';
};

const normalizeAdvice = (raw: unknown): DoctorAdviceItem[] => {
  const base = Date.now();
  if (!raw) return [];
  if (typeof raw === 'string') {
    return raw
      .split(/\n|;|(?<=\.)\s+/)
      .map((text) => text.trim())
      .filter(Boolean)
      .map((text, index) => ({ id: base + index, text, status: 'ACTIVE' }));
  }
  if (Array.isArray(raw)) {
    return raw
      .map((item, index) => {
        if (typeof item === 'string') {
          return { id: base + index, text: item.trim(), status: 'ACTIVE' };
        }
        if (item && typeof item === 'object') {
          const record = item as Record<string, unknown>;
          const text = String(record.text ?? record.advice ?? '').trim();
          if (!text) return null;
          return {
            id: typeof record.id === 'number' ? record.id : base + index,
            text,
            status: 'ACTIVE',
          };
        }
        return null;
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }
  return [];
};

export interface NormalizedAiResult {
  diagnosis: { provisional: string; notes: string };
  testsRecommended: TestRecommendation[];
  medications: Medication[];
  doctorAdvice: DoctorAdviceItem[];
  followUp: { afterDays: number; instructions: string };
}

/** Normalises AI output into the exact shapes the server's Joi validator accepts. */
export const normalizeAiResult = (raw: AiAnalysis | null | undefined): NormalizedAiResult => {
  const data = (raw ?? {}) as AiAnalysis;
  const base = Date.now();

  const testsRecommended: TestRecommendation[] = Array.isArray(data.testsRecommended)
    ? data.testsRecommended.map((test, index) => {
        const record = test as unknown as Record<string, unknown>;
        const name = typeof test === 'string' ? test : String(record.name ?? '').trim() || 'Unknown test';
        return {
          id: typeof record.id === 'number' ? record.id : base + index,
          name,
          category: (record.category as string) || categorizeTest(name),
          urgency: (record.urgency as string) || 'routine',
          instructions: (record.instructions as string) || '',
          status: 'ACTIVE',
        };
      })
    : [];

  const medications: Medication[] = Array.isArray(data.medications)
    ? data.medications.map((med, index) => {
        const record = med as unknown as Record<string, unknown>;
        return {
          id: typeof record.id === 'number' ? record.id : base + index + 100,
          name: String(record.name ?? '').trim() || 'Unknown medicine',
          dosage: String(record.dosage ?? '').trim() || 'As directed',
          timing: toTiming(record.timing),
          foodRelation: toFoodRelation(record.foodRelation ?? record.timing),
          duration: String(record.duration ?? '').trim() || '5 days',
          instructions: String(record.instructions ?? '').trim(),
          status: 'ACTIVE',
        };
      })
    : [];

  const followUp = (data.followUp ?? {}) as { afterDays?: number; instructions?: string };

  return {
    diagnosis: {
      provisional: data.diagnosis?.provisional ?? '',
      notes: data.diagnosis?.notes ?? '',
    },
    testsRecommended,
    medications,
    doctorAdvice: normalizeAdvice(data.doctorAdvice),
    followUp: {
      afterDays: followUp.afterDays ?? 7,
      instructions: followUp.instructions ?? '',
    },
  };
};

export interface ExtractMedicalOptions {
  language: 'en' | 'hindi';
  patientName?: string;
  doctorName?: string;
  clinicName?: string;
}

export const extractMedicalData = async (
  transcript: string,
  options: ExtractMedicalOptions,
): Promise<NormalizedAiResult> => {
  const filtered = extractTriggeredText(transcript);
  if (!filtered) {
    throw new Error('No speech detected. Dictate the consultation, then extract.');
  }

  const redacted = redactPII(filtered, {
    patientName: options.patientName,
    doctorName: options.doctorName,
    clinicName: options.clinicName,
  });

  if (!redacted) {
    throw new Error('Nothing remained after removing personal information.');
  }

  const response = await aiApi.extractMedicalData({
    text: redacted,
    language: options.language,
  });

  const payload = response.data as AiAnalysis & { data?: AiAnalysis };
  const result = payload?.data ?? payload;
  return normalizeAiResult(result);
};

export const emptyAiResult = (): NormalizedAiResult => ({
  diagnosis: { provisional: '', notes: '' },
  testsRecommended: [],
  medications: [],
  doctorAdvice: [],
  followUp: { afterDays: 7, instructions: '' },
});