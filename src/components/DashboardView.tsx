import { Loader2, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from '../i18n';
import { clubsApi } from '../services/clubs.service';
import { Club, DashboardData } from '../types';
import { ClubHero } from './dashboard/ClubHero';
import { ClubMetrics } from './dashboard/ClubMetrics';
import { CompetitionBoard } from './dashboard/CompetitionBoard';
import { MatchdayCard } from './dashboard/MatchdayCard';

export function DashboardView({ club, squadCount, onMatchSimulated }: { club: Club; squadCount: number; onMatchSimulated?: () => void | Promise<void> }) {
  const { t } = useTranslation();
  const [revision, setRevision] = useState(0);
  const [snapshot, setSnapshot] = useState<{
    club: Club;
    data: DashboardData | null;
    failed: boolean;
    revision: number;
  } | null>(null);

  useEffect(() => {
    let active = true;
    clubsApi.getDashboard(club.id).then(data => {
      if (active) setSnapshot({ club, data, failed: false, revision });
    }).catch(() => {
      if (active) setSnapshot({ club, data: null, failed: true, revision });
    });
    return () => { active = false; };
  }, [club, revision]);

  const current = snapshot?.club === club && snapshot.revision === revision ? snapshot : null;
  const data = current?.data;
  const isLoading = current === null;

  return (
    <div className="game-dashboard" aria-busy={isLoading}>
      <ClubHero club={club} data={data?.club} />
      {isLoading && <p className="game-data-status" role="status"><Loader2 className="animate-spin" size={14} /> {t('common.loading')}</p>}
      {current?.failed && <div className="game-data-status" role="status">{t('v2.dashboardError')}<button type="button" onClick={() => setRevision(value => value + 1)}><RefreshCw size={14} />{t('common.refresh')}</button></div>}
      <ClubMetrics data={data ?? null} squadCount={squadCount} />
      <div className="game-dashboard-boards">
        <MatchdayCard club={club} next={data?.next_match} last={data?.last_match} onMatchSimulated={async () => { await onMatchSimulated?.(); setRevision(value => value + 1); }} />
        <CompetitionBoard club={club} competitions={data?.competitions ?? []} />
      </div>
    </div>
  );
}
