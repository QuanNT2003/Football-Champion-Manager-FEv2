import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { Trophy, Globe, RotateCcw, Swords, LayoutGrid, Flag } from 'lucide-react';
import {
  competitionsApi,
  CompetitionCountry,
  CompetitionTeam,
  ConfederationRankingsResponse,
} from '../../services/competitions.service';
import { Competition, GroupStandings, KnockoutBracketResponse, KnockoutRound, PlayerStat, StandingItem } from '../../types';

import { useTranslation } from '../../i18n';
import { useTournamentLocale } from '../../utils/tournamentLocalization';
import { KnockoutBracketSection } from './KnockoutBracketSection';
import { CompetitionFixturesTab } from './CompetitionFixturesTab';
import { CompetitionHistoryTab } from './CompetitionHistoryTab';
import { ConfederationRankingTab } from './ConfederationRankingTab';
import { TeamsListView } from './TeamsListView';
import { LeagueStatsView } from './LeagueStatsView';
import { CompetitionAwardsTab } from './CompetitionAwardsTab';
import { CountrySelectModal } from './CountrySelectModal';
import { getFacepackUrl } from '../../utils/image';

export const GroupKnockoutView: React.FC = () => {
  const currentClub = JSON.parse(localStorage.getItem('fc_club') || '{}');
  const { t } = useTranslation();
  const { comp, group } = useTournamentLocale();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const isYouth = location.pathname.includes('/youth') || searchParams.get('type') === 'youth';
  const userClubCountryId = currentClub?.country_id?.toString() || '1';
  const queryCountryId = searchParams.get('countryId');
  const viewingCountryId = queryCountryId || userClubCountryId;

  // Comp ID: 8 (C1), 9 (C2), 10 (C3), 11 (World Cup), 12 (Euro), 13 (U21 Cup)
  const queryCompId = searchParams.get('id');
  const compId = queryCompId || (isYouth ? '13' : '8');

  const [activeTab, setActiveTab] = useState<'groups' | 'bracket' | 'fixtures' | 'history' | 'ranking' | 'teams' | 'stats' | 'awards'>('groups');
  const [loading, setLoading] = useState<boolean>(true);
  const [countries, setCountries] = useState<CompetitionCountry[]>([]);
  const [currentComp, setCurrentComp] = useState<Competition | null>(null);
  const [confedRankings, setConfedRankings] = useState<ConfederationRankingsResponse | null>(null);

  // Group stage
  const [groups, setGroups] = useState<GroupStandings[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');

  // Knockout stage
  const [knockoutBracket, setKnockoutBracket] = useState<KnockoutBracketResponse | null>(null);
  const [selectedRoundName, setSelectedRoundName] = useState<string>('');

  // Teams & Stats
  const [teams, setTeams] = useState<CompetitionTeam[]>([]);
  const [topScorers, setTopScorers] = useState<PlayerStat[]>([]);
  const [topAssists, setTopAssists] = useState<PlayerStat[]>([]);
  const [topPlayers, setTopPlayers] = useState<PlayerStat[]>([]);
  const [showCountryModal, setShowCountryModal] = useState<boolean>(false);
  const reqRef = useRef(0);

  // Reset ranking tab when navigating to Youth Cup where it does not exist
  useEffect(() => {
    if (isYouth && activeTab === 'ranking') {
      setActiveTab('groups');
    }
  }, [isYouth, activeTab]);

  // Load countries
  useEffect(() => {
    competitionsApi.getCountries()
      .then((res) => setCountries(Array.isArray(res) ? res : []))
      .catch((err) => console.error('Failed to load countries:', err));
  }, []);

  // Load Group + Knockout Data
  useEffect(() => {
    const reqId = ++reqRef.current;
    const loadData = async () => {
      try {
        setLoading(true);

        // 1. Comp detail
        const comps = await competitionsApi.getAll(viewingCountryId);
        if (reqId !== reqRef.current) return;
        const compList: Competition[] = Array.isArray(comps) ? comps : (comps as any)?.items || [];
        
        let effectiveCompId = queryCompId;
        if (isYouth) {
          if (!effectiveCompId || effectiveCompId === '8') {
            const youthComp = compList.find(
              (c) => c.type === 'YOUTH_CUP' || c.code === 'DOMESTIC_YOUTH_CUP_U21' || c.name?.toLowerCase().includes('u21')
            );
            effectiveCompId = youthComp ? youthComp.id.toString() : '13';
          }
        } else if (!effectiveCompId) {
          effectiveCompId = '8';
        }

        const found = compList.find((c) => c.id.toString() === effectiveCompId.toString()) || null;
        setCurrentComp(found);

        // 2. Standings & Groups
        const res = await competitionsApi.getStandings(effectiveCompId, viewingCountryId);
        if (reqId !== reqRef.current) return;
        if (res && 'groups' in res && res.groups) {
          setGroups(res.groups);
          if (res.groups.length > 0 && !selectedGroupId) {
            setSelectedGroupId(res.groups[0].id);
          }
        } else {
          setGroups([]);
        }

        // 3. Knockout bracket
        const bracket = await competitionsApi.getKnockoutBracket(effectiveCompId, viewingCountryId);
        if (reqId !== reqRef.current) return;
        setKnockoutBracket(bracket);
        if (bracket?.rounds && bracket.rounds.length > 0) {
          setSelectedRoundName(bracket.rounds[bracket.rounds.length - 1].roundName);
        }

        // 4. Teams
        const teamsData = await competitionsApi.getTeams(effectiveCompId, viewingCountryId);
        if (reqId !== reqRef.current) return;
        setTeams(Array.isArray(teamsData) ? teamsData : []);

        // 5. Stats & Confederation Rankings (for Continental Cups)
        const [scorers, assists, bestPlayers, confedData] = await Promise.all([
          competitionsApi.getTopScorers(effectiveCompId, viewingCountryId, 10),
          competitionsApi.getTopAssists(effectiveCompId, viewingCountryId, 10),
          competitionsApi.getTopPlayers(effectiveCompId, viewingCountryId, 10),
          !isYouth
            ? competitionsApi.getConfederationRankings(viewingCountryId).catch(() => null)
            : Promise.resolve(null),
        ]);
        if (reqId !== reqRef.current) return;
        setTopScorers(Array.isArray(scorers) ? scorers : []);
        setTopAssists(Array.isArray(assists) ? assists : []);
        setTopPlayers(Array.isArray(bestPlayers) ? bestPlayers : []);
        setConfedRankings(confedData);

      } catch (err) {
        if (reqId === reqRef.current) {
          console.error('Failed to load group + knockout data:', err);
        }
      } finally {
        if (reqId === reqRef.current) {
          setLoading(false);
        }
      }
    };

    loadData();
  }, [compId, viewingCountryId, isYouth, queryCompId]);

  const allKnockoutRounds = useMemo(() => {
    return knockoutBracket?.rounds || [];
  }, [knockoutBracket]);

  const filteredKnockoutRounds = useMemo(() => {
    if (!selectedRoundName) return allKnockoutRounds;
    return allKnockoutRounds.filter((r) => r.roundName === selectedRoundName);
  }, [allKnockoutRounds, selectedRoundName]);

  const viewingCountry = countries.find((c) => c.id === viewingCountryId);
  const viewingCountryName = viewingCountry?.name || currentComp?.country?.name || 'Vietnam';
  const currentClubId = currentClub?.id?.toString() || '';

  return (
    <div className="standings-page" style={{ padding: '1.5rem', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header bar */}
      <div className="card" style={{ marginBottom: '1.25rem', padding: '1.25rem 1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '1.35rem', fontWeight: 800, color: 'var(--game-ink)', margin: 0 }}>
              <Trophy size={24} color="var(--game-accent)" />
              <span>{currentComp?.displayName || currentComp?.name
                ? comp(currentComp?.displayName || currentComp?.name || '')
                : isYouth
                  ? t('standings.youth_cup_fallback', { country: viewingCountryName })
                  : t('standings.continental_club_default')}</span>
            </h2>

            {/* Badge Format */}
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 10px',
                borderRadius: '20px',
                fontSize: '0.78rem',
                fontWeight: 700,
                backgroundColor: 'var(--game-accent-soft)', color: 'var(--game-accent)', border: '1px solid var(--game-green-line)',
              }}
            >
              <LayoutGrid size={14} />
              <span>{isYouth ? t('standings.format_youth_group_ko', 'Cúp Trẻ U21 (Vòng Bảng & Knockout 16 Đội)') : t('standings.format_group_knockout')}</span>
            </span>

            {/* Confederation Selector Pills for Continental Cups */}
            {!isYouth && confedRankings && confedRankings.confederations.length > 0 && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '3px 6px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--game-raised)',
                  border: '1px solid var(--game-line)',
                  flexWrap: 'wrap',
                }}
              >
                <Globe size={14} color="var(--game-accent)" style={{ margin: '0 4px' }} />
                {confedRankings.confederations.map((c) => {
                  const isActive = confedRankings.confederation?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        if (isActive) return;
                        const nextParams = new URLSearchParams(searchParams);
                        if (queryCompId) nextParams.set('id', queryCompId);
                        nextParams.set('countryId', c.representativeCountryId);
                        setSelectedGroupId('');
                        setSearchParams(nextParams);
                      }}
                      title={c.name}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '7px',
                        fontSize: '0.78rem',
                        fontWeight: 800,
                        border: isActive ? '1px solid var(--game-green-line)' : '1px solid transparent',
                        backgroundColor: isActive ? 'var(--game-green-strong)' : 'transparent',
                        color: isActive ? 'var(--game-on-color)' : 'var(--game-muted)',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {c.code}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Country Selector Button for Youth Cup */}
            {isYouth && (
              <button
                type="button"
                onClick={() => setShowCountryModal(true)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '5px 12px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--game-surface)',
                  color: 'var(--game-accent)',
                  border: '1.5px solid var(--game-green-line)',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                  transition: 'all 0.15s ease',
                }}
              >
                <Flag size={14} />
                <span>{viewingCountryName} ({t('standings.nation_count', { count: countries.length || 96 })})</span>
              </button>
            )}
          </div>

          {/* Tabs */}
          <div style={{ display: 'flex', flexWrap: 'wrap', background: 'var(--game-raised)', padding: '4px', borderRadius: '10px', gap: '4px' }}>
            <button
              type="button"
              style={{
                borderRadius: '8px',
                padding: '7px 14px',
                fontSize: '0.85rem',
                fontWeight: 700,
                border: 'none',
                cursor: 'pointer',
                backgroundColor: activeTab === 'groups' ? 'var(--game-green-strong)' : 'transparent',
                color: activeTab === 'groups' ? 'var(--game-on-color)' : 'var(--game-muted)',
                transition: 'all 0.2s',
              }}
              onClick={() => setActiveTab('groups')}
            >
              {isYouth ? t('standings.group_stage_youth', 'Vòng Bảng U21') : t('standings.group_stage', 'Vòng Bảng')} ({groups.length || 8})
            </button>

            <button
              type="button"
              style={{
                borderRadius: '8px',
                padding: '7px 14px',
                fontSize: '0.85rem',
                fontWeight: 700,
                border: 'none',
                cursor: 'pointer',
                backgroundColor: activeTab === 'bracket' ? 'var(--game-green-strong)' : 'transparent',
                color: activeTab === 'bracket' ? 'var(--game-on-color)' : 'var(--game-muted)',
                transition: 'all 0.2s',
              }}
              onClick={() => setActiveTab('bracket')}
            >
              {t('standings.bracket', 'Vòng Knockout')}
            </button>

            <button
              type="button"
              style={{
                borderRadius: '8px',
                padding: '7px 14px',
                fontSize: '0.85rem',
                fontWeight: 700,
                border: 'none',
                cursor: 'pointer',
                backgroundColor: activeTab === 'fixtures' ? 'var(--game-green-strong)' : 'transparent',
                color: activeTab === 'fixtures' ? 'var(--game-on-color)' : 'var(--game-muted)',
                transition: 'all 0.2s',
              }}
              onClick={() => setActiveTab('fixtures')}
            >
              {t('standings.tab_fixtures', 'Lịch Đấu Vòng Này')}
            </button>

            {!isYouth && (
              <button
                type="button"
                style={{
                  borderRadius: '8px',
                  padding: '7px 14px',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  border: 'none',
                  cursor: 'pointer',
                  backgroundColor: activeTab === 'ranking' ? 'var(--game-green-strong)' : 'transparent',
                  color: activeTab === 'ranking' ? 'var(--game-on-color)' : 'var(--game-muted)',
                  transition: 'all 0.2s',
                }}
                onClick={() => setActiveTab('ranking')}
              >
                {t('standings.tab_ranking', 'Xếp Hạng Châu Lục')}
              </button>
            )}

            <button
              type="button"
              style={{
                borderRadius: '8px',
                padding: '7px 16px',
                fontSize: '0.88rem',
                fontWeight: 700,
                border: 'none',
                cursor: 'pointer',
                backgroundColor: activeTab === 'teams' ? 'var(--game-green-strong)' : 'transparent',
                color: activeTab === 'teams' ? 'var(--game-on-color)' : 'var(--game-muted)',
                transition: 'all 0.2s',
              }}
              onClick={() => setActiveTab('teams')}
            >
              {t('standings.tab_teams', 'Đội Tham Gia')} ({teams.length})
            </button>

            <button
              type="button"
              style={{
                borderRadius: '8px',
                padding: '7px 16px',
                fontSize: '0.88rem',
                fontWeight: 700,
                border: 'none',
                cursor: 'pointer',
                backgroundColor: activeTab === 'stats' ? 'var(--game-green-strong)' : 'transparent',
                color: activeTab === 'stats' ? 'var(--game-on-color)' : 'var(--game-muted)',
                transition: 'all 0.2s',
              }}
              onClick={() => setActiveTab('stats')}
            >
              {t('standings.player_stats_tab', 'Thống Kê')}
            </button>

            <button
              type="button"
              style={{
                borderRadius: '8px',
                padding: '7px 14px',
                fontSize: '0.85rem',
                fontWeight: 700,
                border: 'none',
                cursor: 'pointer',
                backgroundColor: activeTab === 'history' ? 'var(--game-green-strong)' : 'transparent',
                color: activeTab === 'history' ? 'var(--game-on-color)' : 'var(--game-muted)',
                transition: 'all 0.2s',
              }}
              onClick={() => setActiveTab('history')}
            >
              {t('standings.tab_history', 'Lịch Sử')}
            </button>
            <button
              type="button"
              style={{
                borderRadius: '8px',
                padding: '7px 14px',
                fontSize: '0.85rem',
                fontWeight: 700,
                border: 'none',
                cursor: 'pointer',
                backgroundColor: activeTab === 'awards' ? 'var(--game-green-strong)' : 'transparent',
                color: activeTab === 'awards' ? 'var(--game-on-color)' : 'var(--game-muted)',
                transition: 'all 0.2s',
              }}
              onClick={() => setActiveTab('awards')}
            >
              {t('awards.comp_tab', 'Giải thưởng')}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      {loading ? (
        <div className="card text-center" style={{ padding: '3rem' }}>
          <p style={{ color: 'var(--game-muted)', fontWeight: 600 }}>{t('standings.loading_comp', 'Đang tải dữ liệu giải đấu...')}</p>
        </div>
      ) : activeTab === 'groups' ? (
        <div>
          {/* Banner Thể thức đi tiếp */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '12px 16px',
              borderRadius: '12px',
              backgroundColor: 'var(--game-accent-soft)',
              border: '1px solid var(--game-green-line)',
              color: 'var(--game-accent)',
              fontSize: '0.88rem',
              marginBottom: '1.25rem',
              fontWeight: 600,
            }}
          >
            <span style={{ fontSize: '1.2rem' }}>📌</span>
            <span>
              {isYouth
                ? t('standings.youth_progression_banner', 'Thể thức Cúp Trẻ U21: 32 CLB tranh tài qua 8 bảng (A - H). Đội Nhất & Nhì mỗi bảng (16 đội) sẽ giành vé vào vòng Knockout 1/8 (Round of 16).')
                : t('standings.group_progression_banner', 'Thể thức Vòng Bảng: Top 2 đội dẫn đầu mỗi bảng giành vé bước tiếp vào vòng đấu loại trực tiếp Knockout.')}
            </span>
          </div>

          {/* Group Grid: Hiển thị các bảng A..H */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '1.25rem' }}>
            {groups.map((grp) => {
              const hasMyClub = grp.standings?.some((st: any) => {
                const cId = st.club?.id || st.club_id;
                return cId && cId.toString() === currentClubId;
              });

              return (
                <div
                  key={grp.id}
                  className="card"
                  style={{
                    padding: '1rem',
                    borderRadius: '14px',
                    border: hasMyClub ? '2px solid var(--game-success)' : '1px solid var(--game-line)',
                    boxShadow: hasMyClub ? '0 6px 20px rgba(22, 163, 74, 0.16)' : '0 1px 3px rgba(0,0,0,0.05)',
                    position: 'relative',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem', borderBottom: '1px solid var(--game-line)', paddingBottom: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: hasMyClub ? 'var(--game-accent)' : 'var(--game-ink)' }}>
                        {group(grp.name)}
                      </h4>
                      {hasMyClub && (
                        <span
                          style={{
                            fontSize: '0.68rem',
                            fontWeight: 800,
                            padding: '2px 8px',
                            borderRadius: '12px',
                            background: 'var(--game-green-strong)',
                            color: 'var(--game-gold)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.15)',
                          }}
                        >
                          <span>⭐</span> {t('standings.your_group')}
                        </span>
                      )}
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--game-muted)', fontWeight: 600 }}>{t('standings.group_team_count', { count: grp.standings.length })}</span>
                  </div>

                  <table style={{ width: '100%', fontSize: '0.82rem', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ color: 'var(--game-muted)', textAlign: 'left', borderBottom: '1px solid var(--game-line)' }}>
                        <th style={{ padding: '4px' }}>#</th>
                        <th style={{ padding: '4px' }}>{t('standings.col_club')}</th>
                        <th style={{ padding: '4px', textAlign: 'center' }}>{t('standings.col_played')}</th>
                        <th style={{ padding: '4px', textAlign: 'center' }}>{t('standings.col_gd')}</th>
                        <th style={{ padding: '4px', textAlign: 'center', fontWeight: 800 }}>{t('standings.col_points')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {grp.standings.map((st, idx) => {
                        const isMyTeam = st.club?.id === currentClubId;
                        return (
                          <tr
                            key={st.id}
                            style={{
                              borderBottom: '1px solid var(--game-line)',
                              backgroundColor: isMyTeam
                                ? 'rgba(34, 197, 94, 0.14)'
                                : idx < 2
                                ? 'rgba(22, 163, 74, 0.06)'
                                : 'transparent',
                              borderLeft: isMyTeam ? '4px solid var(--game-success)' : '4px solid transparent',
                              fontWeight: isMyTeam ? 800 : 500,
                            }}
                          >
                            <td style={{ padding: '6px 4px', color: isMyTeam ? 'var(--game-accent)' : idx < 2 ? 'var(--game-accent)' : 'var(--game-muted)', fontWeight: 700 }}>
                              {idx + 1}
                            </td>
                            <td style={{ padding: '6px 4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                              {getFacepackUrl(st.club?.logo_url) ? (
                                <img src={getFacepackUrl(st.club?.logo_url)} alt="" style={{ width: 16, height: 16, objectFit: 'contain' }} />
                              ) : (
                                <span style={{ width: 16, height: 16, borderRadius: '50%', background: 'var(--game-line-strong)', display: 'inline-block' }} />
                              )}
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '120px', color: isMyTeam ? 'var(--game-accent)' : 'var(--game-ink)' }}>
                                {st.club?.short_name || st.club?.name}
                              </span>
                              {isMyTeam && (
                                <span
                                  style={{
                                    fontSize: '0.62rem',
                                    fontWeight: 800,
                                    padding: '1px 5px',
                                    borderRadius: '4px',
                                    backgroundColor: 'var(--game-green-strong)',
                                    color: 'var(--game-on-color)',
                                  }}
                                >
                                  {t('common.you')}
                                </span>
                              )}
                            </td>
                            <td style={{ padding: '6px 4px', textAlign: 'center', color: 'var(--game-muted)' }}>{st.played}</td>
                            <td style={{ padding: '6px 4px', textAlign: 'center', color: st.goal_difference > 0 ? 'var(--game-accent)' : st.goal_difference < 0 ? 'var(--game-danger)' : 'var(--game-muted)' }}>
                              {st.goal_difference > 0 ? `+${st.goal_difference}` : st.goal_difference}
                            </td>
                            <td style={{ padding: '6px 4px', textAlign: 'center', fontWeight: 800, color: isMyTeam ? 'var(--game-accent)' : 'var(--game-ink)' }}>
                              {st.points}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  {/* Footer Chú thích Bảng */}
                  <div style={{ marginTop: '8px', paddingTop: '6px', borderTop: '1px solid var(--game-line)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--game-accent)', fontWeight: 700 }}>
                    <span>🟢 {t('standings.group_qualify_note')}</span>
                    <span style={{ color: hasMyClub ? 'var(--game-accent)' : 'var(--game-dim)', fontWeight: hasMyClub ? 800 : 500 }}>
                      {hasMyClub ? `⭐ ${t('standings.your_group')}` : t('standings.group_round_robin_short')}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : activeTab === 'bracket' ? (
        <KnockoutBracketSection
          knockoutBracket={knockoutBracket}
          selectedRoundName={selectedRoundName}
          setSelectedRoundName={setSelectedRoundName}
          allKnockoutRounds={allKnockoutRounds}
          filteredKnockoutRounds={filteredKnockoutRounds}
          currentClubId={currentClubId}
        />
      ) : activeTab === 'fixtures' ? (
        <CompetitionFixturesTab
          competitionId={currentComp?.id || compId}
          countryId={viewingCountryId}
          currentClubId={currentClubId}
        />
      ) : activeTab === 'history' ? (
        <CompetitionHistoryTab
          competitionId={currentComp?.id || compId}
          countryId={viewingCountryId}
          currentClubId={currentClubId}
        />
      ) : activeTab === 'ranking' && !isYouth ? (
        <ConfederationRankingTab
          confederation={confedRankings?.confederation || null}
          rankings={confedRankings?.rankings || []}
          loading={loading}
          userClubCountryId={userClubCountryId}
        />
      ) : activeTab === 'teams' ? (
        <TeamsListView
          teams={teams}
          currentClubId={currentClubId}
        />
      ) : activeTab === 'awards' ? (
        <CompetitionAwardsTab
          competitionId={currentComp?.id || compId}
          countryId={viewingCountryId}
        />
      ) : (
        <LeagueStatsView
          topScorers={topScorers}
          topAssists={topAssists}
          topPlayers={topPlayers}
        />
      )}

      {/* Country Selection Modal */}
      {showCountryModal && (
        <CountrySelectModal
          isOpen={showCountryModal}
          onClose={() => setShowCountryModal(false)}
          allCountries={countries}
          viewingCountryId={viewingCountryId}
          loading={false}
          onSelectCountry={(c) => {
            setSearchParams({ countryId: c.id });
            setShowCountryModal(false);
          }}
        />
      )}
    </div>
  );
};

export default GroupKnockoutView;
