import React, { useEffect, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { Award, Filter, Loader2 } from 'lucide-react';
import {
  AwardCatalogResponse,
  AwardOverviewResponse,
  AwardPlayerEntry,
  awardsApi,
  WorldXiResponse,
} from '../../services/awards.service';
import { playersApi } from '../../services/players.service';
import { Player } from '../../types';
import { useTranslation } from '../../i18n';
import { AwardTopThreeShowcase } from './AwardTopThreeShowcase';
import { AwardHistoryTable } from './AwardHistoryTable';
import { WorldXiPitch } from './WorldXiPitch';
import './awards.css';

const WORLD_XI_CODE = 'FIFPRO_WORLD_XI';

export const AwardsView: React.FC = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const outlet = useOutletContext<{ setSelectedPlayer?: (player: Player | null) => void }>() || {};

  const activeCode = (searchParams.get('code') || 'BALLON_DOR').toUpperCase();
  const isWorldXi = activeCode === WORLD_XI_CODE;

  const [catalog, setCatalog] = useState<AwardCatalogResponse | null>(null);
  const [overview, setOverview] = useState<AwardOverviewResponse | null>(null);
  const [worldXi, setWorldXi] = useState<WorldXiResponse | null>(null);
  const [selectedXiSeasonId, setSelectedXiSeasonId] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    awardsApi
      .getCatalog()
      .then((res) => setCatalog(res))
      .catch((err) => console.error('Failed to load awards catalog:', err));
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        if (isWorldXi) {
          const data = await awardsApi.getWorldXi(selectedXiSeasonId);
          if (!cancelled) setWorldXi(data);
        } else {
          const data = await awardsApi.getOverview(activeCode);
          if (!cancelled) setOverview(data);
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err?.message || t('awards.load_error', 'Failed to load awards data'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [activeCode, isWorldXi, selectedXiSeasonId, t]);

  const handleSelectAward = (code: string) => {
    setSelectedXiSeasonId(undefined);
    setSearchParams({ code });
  };

  const handleSelectPlayer = async (entry: AwardPlayerEntry) => {
    if (!outlet.setSelectedPlayer) return;
    try {
      const full = await playersApi.getPlayerById(entry.playerId);
      if (full) {
        outlet.setSelectedPlayer(full);
        return;
      }
    } catch (err) {
      console.error('Failed to load player details:', err);
    }
    outlet.setSelectedPlayer({
      id: entry.playerId,
      name: entry.playerName,
      first_name: entry.playerName,
      last_name: '',
      photo_url: entry.photoUrl,
    } as any);
  };

  const globalItems = catalog?.global || [
    { code: 'BALLON_DOR', name: "Ballon d'Or" },
    { code: 'GOLDEN_BOOT_GLOBAL', name: 'European Golden Boot' },
    { code: 'PLAYMAKER_AWARD', name: 'Global Playmaker' },
    { code: 'YASHIN_TROPHY', name: 'Yashin Trophy' },
    { code: 'GOLDEN_BOY', name: 'Golden Boy (U21)' },
  ];
  const teamItem = catalog?.team || { code: WORLD_XI_CODE, name: 'FIFPro World XI' };

  const getAwardLabel = (code: string, fallback: string) =>
    t(`awards.name_${code}`, fallback);

  return (
    <div className="awards-page">
      <div className="awards-header">
        <div className="awards-header-title">
          <Award size={28} color="var(--game-accent)" />
          <div>
            <h1>{t('awards.global_title', 'Global Awards')}</h1>
            <p>{t('awards.subtitle', 'Honoring the finest individual performers across world football each season')}</p>
          </div>
        </div>
      </div>

      {/* Award Option Selector */}
      <div className="awards-filter-bar">
        <div className="awards-select-group">
          <label htmlFor="awards-selector" className="awards-select-label">
            <Filter size={15} color="var(--game-accent)" />
            <span>{t('awards.select_award', 'Select Award')}:</span>
          </label>
          <select
            id="awards-selector"
            className="awards-select"
            value={activeCode}
            onChange={(e) => handleSelectAward(e.target.value)}
          >
            <optgroup label={t('awards.global_title', 'Global Awards')}>
              {globalItems.map((item) => (
                <option key={item.code} value={item.code}>
                  {getAwardLabel(item.code, item.name)}
                </option>
              ))}
            </optgroup>
            <optgroup label={t('awards.world_xi_title', 'FIFPro World XI')}>
              <option value={teamItem.code}>
                {getAwardLabel(teamItem.code, teamItem.name)}
              </option>
            </optgroup>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="awards-section-card awards-empty">
          <Loader2 size={24} className="animate-spin" style={{ margin: '0 auto 0.5rem' }} />
          <div>{t('awards.loading', 'Loading...')}</div>
        </div>
      ) : error ? (
        <div className="awards-section-card awards-empty" style={{ color: 'var(--game-danger, #ef4444)' }}>
          {error}
        </div>
      ) : isWorldXi && worldXi ? (
        <WorldXiPitch
          data={worldXi}
          onSelectSeason={(sId) => setSelectedXiSeasonId(sId)}
          onSelectPlayer={handleSelectPlayer}
        />
      ) : overview ? (
        <>
          <AwardTopThreeShowcase
            seasonNumber={overview.currentSeason?.seasonNumber}
            isFinalized={overview.currentSeason?.isFinalized}
            top3={overview.currentSeason?.top3 || []}
            onSelectPlayer={handleSelectPlayer}
          />
          <AwardHistoryTable
            history={overview.history || []}
            onSelectPlayer={handleSelectPlayer}
          />
        </>
      ) : null}
    </div>
  );
};
