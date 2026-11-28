import type { Language } from '../i18n/types';

// Explicit types take precedence over words in a sponsor, player or club name.
const categories: Record<string, { vi: string; en: string; abbr: string; icon: string }> = {
  MATCH_RESULT: { vi: 'Kết quả trận đấu', en: 'Match result', abbr: 'FT', icon: '⚽' },
  INJURY: { vi: 'Chấn thương', en: 'Injury', abbr: '+', icon: '🩺' },
  SUSPENSION: { vi: 'Treo giò', en: 'Suspension', abbr: '!', icon: '🟥' },
  FINANCE: { vi: 'Tài chính', en: 'Finance', abbr: '€', icon: '💰' },
  SPONSORSHIP: { vi: 'Tài trợ', en: 'Sponsorship', abbr: '€', icon: '🤝' },
  YOUTH_INTAKE: { vi: 'Học viện', en: 'Academy', abbr: 'U21', icon: '🌱' },
};

export function clubNewsCategory(type: string | undefined, language: Language) {
  const category = type ? categories[type] : undefined;
  return category ? { ...category, label: category[language] } : null;
}
