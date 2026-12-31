interface CompetitionLink {
  id: string;
  competition_type?: string;
  type?: string;
  tier?: number;
}

/** League pages select by tier; cup pages select by competition ID. */
export function competitionDestination(item: CompetitionLink, countryId?: string) {
  const type = (item.competition_type || item.type || '').toUpperCase();
  const country = countryId ? `&countryId=${encodeURIComponent(countryId)}` : '';
  const isNationalTeam = (type.includes('NATIONAL') && !type.includes('DOMESTIC')) || type === 'WORLD_CUP';
  const route = type.includes('YOUTH') ? 'youth'
    : isNationalTeam ? 'international'
    : type.includes('CONTINENTAL') ? 'continental'
    : type.includes('CUP') || type.includes('KNOCKOUT') ? 'cup' : 'league';
  return route === 'league'
    ? `/competitions/league?tier=${item.tier ?? 1}${country}`
    : `/competitions/${route}?id=${encodeURIComponent(item.id)}${country}`;
}
