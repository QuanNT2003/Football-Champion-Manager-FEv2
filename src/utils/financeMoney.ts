export function formatFinanceCash(amount: number, language: string) {
  return `€${amount.toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US', { maximumFractionDigits: 2 })}`;
}

export function formatFinanceDate(value: string, language: string) {
  return new Date(value).toLocaleDateString(language === 'vi' ? 'vi-VN' : 'en-GB', { timeZone: 'UTC' });
}

export function formatFinanceTimestamp(value: string, language: string) {
  return new Date(value).toLocaleString(language === 'vi' ? 'vi-VN' : 'en-GB', {
    timeZone: 'UTC', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}
