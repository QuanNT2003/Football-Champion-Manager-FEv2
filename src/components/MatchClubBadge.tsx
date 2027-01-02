import { useEffect, useState } from 'react';
import { getFacepackUrl } from '../utils/image';

export function MatchClubBadge({ name, logoUrl, large = false }: { name: string; logoUrl?: string | null; large?: boolean }) {
  const [failed, setFailed] = useState(false);
  const resolvedLogoUrl = getFacepackUrl(logoUrl);
  useEffect(() => setFailed(false), [resolvedLogoUrl]);
  const className = `match-club-crest${large ? ' large' : ''}`;
  return resolvedLogoUrl && !failed
    ? <img className={className} src={resolvedLogoUrl} alt="" onError={() => setFailed(true)} />
    : <span className={`${className} fallback`} aria-hidden="true">{name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('')}</span>;
}
