export type ConsultationCommand = 'extract' | 'save' | 'print' | 'clear' | null;

const EXTRACT_COMMANDS = [
  'extract medical data',
  'extract data',
  'analyse',
  'analyze',
  'डेटा निकालो',
  'डेटा निकालें',
  'एआई',
];

const SAVE_COMMANDS = ['save consultation', 'save', 'submit', 'सेव', 'जमा करो', 'सबमिट'];

const PRINT_COMMANDS = ['print prescription', 'print', 'प्रिंट'];

const CLEAR_COMMANDS = ['clear all', 'clear', 'सब मिटाओ', 'साफ़ करें', 'reset'];

const findCommand = (text: string, commands: string[]): boolean =>
  commands.some((command) => {
    const escaped = command.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?:^|\\s)${escaped}(?:$|\\s|[.,!?])`, 'i').test(text);
  });

/**
 * Detects a doctor-consultation voice command. Longer/more specific
 * commands win so "save consultation" does not get read as "consultation".
 */
export const parseConsultationCommand = (text: string): ConsultationCommand => {
  const lower = ` ${text.toLowerCase().trim()} `;
  if (findCommand(lower, EXTRACT_COMMANDS)) return 'extract';
  if (findCommand(lower, SAVE_COMMANDS)) return 'save';
  if (findCommand(lower, PRINT_COMMANDS)) return 'print';
  if (findCommand(lower, CLEAR_COMMANDS)) return 'clear';
  return null;
};

export const parseIntakeCommand = (text: string): 'save' | 'clear' | null => {
  const lower = ` ${text.toLowerCase().trim()} `;
  if (findCommand(lower, CLEAR_COMMANDS)) return 'clear';
  if (findCommand(lower, SAVE_COMMANDS)) return 'save';
  return null;
};