const WORD_MAP: Record<string, string> = {
  zero: '0',
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  शून्य: '0',
  एक: '1',
  दो: '2',
  तीन: '3',
  चार: '4',
  पाँच: '5',
  पांच: '5',
  छह: '6',
  सात: '7',
  आठ: '8',
  नौ: '9',
  ten: '10',
  eleven: '11',
  twelve: '12',
  thirteen: '13',
  fourteen: '14',
  fifteen: '15',
  sixteen: '16',
  seventeen: '17',
  eighteen: '18',
  nineteen: '19',
  twenty: '20',
  thirty: '30',
  forty: '40',
  fifty: '50',
  sixty: '60',
  seventy: '70',
  eighty: '80',
  ninety: '90',
};

/** Converts English/Hindi spoken numerals into digits (web parity). */
export const wordsToNumbers = (text: string): string => {
  if (!text) return '';

  let result = text.replace(
    /\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|शून्य|एक|दो|तीन|चार|पाँच|पांच|छह|सात|आठ|नौ)\b/gi,
    (match) => WORD_MAP[match.toLowerCase()] ?? match,
  );

  result = result.replace(/(\d+)\s+(?:hundred|सौ)/gi, (_, value: string) =>
    String(parseInt(value, 10) * 100),
  );
  result = result.replace(/\b(?:hundred|hundreds|सौ)\b/gi, '100');
  result = result.replace(/(\d+)\s+(?:thousand|हज़ार|हजार)/gi, (_, value: string) =>
    String(parseInt(value, 10) * 1000),
  );
  result = result.replace(/\b(?:thousand|thousands|हज़ार|हजार)\b/gi, '1000');

  return result;
};

/** Returns the last number found after a keyword, if any. */
export const lastNumberAfter = (text: string, keywordPattern: string): string | null => {
  const regex = new RegExp(`(?:${keywordPattern})\\s*(?:is|hai|है)?\\s*(\\d{1,4}(?:\\.\\d{1,2})?)`, 'gi');
  const matches = [...text.matchAll(regex)];
  if (matches.length === 0) return null;
  return matches[matches.length - 1][1] ?? null;
};