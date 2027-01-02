import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Trophy,
  Globe,
  RotateCcw,
  Swords,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import {
  competitionsApi,
  CompetitionCountry,
  CompetitionTeam,
} from '../../services/competitions.service';
import { Competition, StandingItem, GroupStandings, PlayerStat, StandingsZoneRule, StandingsQualificationMeta } from '../../types';

import { useTranslation } from '../../i18n';
import { useTournamentLocale } from '../../utils/tournamentLocalization';
import { LeagueStandingsTable } from './LeagueStandingsTable';
import { CompetitionFixturesTab } from './CompetitionFixturesTab';
import { CompetitionHistoryTab } from './CompetitionHistoryTab';
import { LeagueTransfersTab } from './LeagueTransfersTab';
import { LeagueManagersTab } from './LeagueManagersTab';
import { TeamsListView } from './TeamsListView';
import { LeagueStatsView } from './LeagueStatsView';
import { CompetitionAwardsTab } from './CompetitionAwardsTab';
import { CountrySelectModal } from './CountrySelectModal';

export const LeagueView: React.FC = () => {
  const currentClub = JSON.parse(localStorage.getItem('fc_club') || '{}');
  const currentClubId = currentClub?.id?.toString() || '';
  const clubCompId = currentClub?.current_competition_id?.toString();
  const { t } = useTranslation();
  const { comp, group } = useTournamentLocale();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Country logic
  const userClubCountryId = currentClub?.country_id?.toString() || '1';
  const queryCountryId = searchParams.get('countryId');
  const viewingCountryId = queryCountryId || userClubCountryId;

  // Tier logic (Tier 1..4)
  const queryTier = searchParams.get('tier');
  const [currentTier, setCurrentTier] = useState<number>(queryTier ? Number(queryTier) : 1);

  // Active Main Tab
  const [activeTab, setActiveTab] = useState<'table' | 'fixtures' | 'teams' | 'stats' | 'history' | 'transfers' | 'managers' | 'awards'>('table');

  // Selected Group (for multi-group tiers like Tier 2, 3, 4)
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');

  // Data states
  const [loading, setLoading] = useState<boolean>(true);
  const [countries, setCountries] = useState<CompetitionCountry[]>([]);
  const [domesticComps, setDomesticComps] = useState<Competition[]>([]);
  const [currentComp, setCurrentComp] = useState<Competition | null>(null);
  const [groups, setGroups] = useState<GroupStandings[]>([]);
  const [currentTableRows, setCurrentTableRows] = useState<StandingItem[]>([]);
  const [qualificationRules, setQualificationRules] = useState<StandingsZoneRule[]>([]);
  const [qualificationMeta, setQualificationMeta] = useState<StandingsQualificationMeta | null>(null);
  const [teams, setTeams] = useState<CompetitionTeam[]>([]);
  const [topScorers, setTopScorers] = useState<PlayerStat[]>([]);
  const [topAssists, setTopAssists] = useState<PlayerStat[]>([]);
  const [topPlayers, setTopPlayers] = useState<PlayerStat[]>([]);

  // Country Modal
  const [showCountryModal, setShowCountryModal] = useState<boolean>(false);
  const leagueRequestId = useRef(0);

  // Load countries list
  useEffect(() => {
    competitionsApi.getCountries()
      .then((res) => setCountries(Array.isArray(res) ? res : []))
      .catch((err) => console.error('Failed to load countries:', err));
  }, []);

  // Sync tier state from searchParams
  useEffect(() => {
    if (queryTier) {
      setCurrentTier(Number(queryTier));
    }
  }, [queryTier]);

  // Load domestic competitions for viewing country
  useEffect(() => {
    const loadDomesticComps = async () => {
      try {
        setLoading(true);
        const data = await competitionsApi.getAll(viewingCountryId);
        const list: Competition[] = Array.isArray(data) ? data : (data as any)?.items || [];
        const domesticList = list.filter(
          (c: any) => c.scope === 'DOMESTIC' && (c.competition_type === 'DOMESTIC_LEAGUE' || c.tier)
        );
        setDomesticComps(domesticList);

        // Mặc định chọn giải đấu:
        // Nếu người dùng đang xem quốc gia của CLB mình và không có queryTier trên URL:
        // Tự động tìm giải League mà CLB của người dùng đang tham gia!
        let targetTier = queryTier ? Number(queryTier) : 1;
        if (!queryTier && viewingCountryId === userClubCountryId && clubCompId) {
          const myComp = domesticList.find((c) => c.id.toString() === clubCompId.toString());
          if (myComp && myComp.tier) {
            targetTier = myComp.tier;
            setCurrentTier(myComp.tier);
          }
        }

        // Find current tier competition
        const foundComp = domesticList.find((c) => c.tier === targetTier) || domesticList[0] || null;
        setCurrentComp(foundComp);
      } catch (err) {
        console.error('Failed to load domestic competitions:', err);
      } finally {
        setLoading(false);
      }
    };

    loadDomesticComps();
  }, [viewingCountryId, clubCompId, userClubCountryId]);

  // Load standings, teams, stats for current competition and selected group
  useEffect(() => {
    if (!currentComp) return;

    const loadLeagueData = async () => {
      const requestId = ++leagueRequestId.current;
      try {
        // Keep the current view mounted while the next tier loads to avoid a
        // full-page loading flash on every tier or group click.
        if (currentTableRows.length === 0) setLoading(true);

        // 1. Standings
        const res = await competitionsApi.getStandings(
          currentComp.id,
          viewingCountryId,
          undefined,
          selectedGroupId || undefined
        );

        if (requestId !== leagueRequestId.current) return;
        if (res && 'standings' in res) {
          const fetchedGroups = res.groups || [];
          setGroups(fetchedGroups);
          setQualificationRules(Array.isArray(res.qualificationRules) ? res.qualificationRules : []);
          setQualificationMeta(res.qualificationMeta ?? null);

          // Tự động chọn Group có CLB của người dùng nếu có:
          let effectiveGroup = selectedGroupId;
          if (fetchedGroups.length > 0) {
            const myGroup = fetchedGroups.find((g: any) =>
              g.standings?.some((s: any) => {
                const cId = s.club?.id || s.club_id;
                return cId && cId.toString() === currentClubId;
              })
            );

            // Nếu chưa có group hợp lệ được chọn, hoặc nếu vừa đổi tier:
            // ƯU TIÊN CHỌN BẢNG CỦA CLB MÌNH!
            if (!effectiveGroup || !fetchedGroups.some(g => g.id === effectiveGroup)) {
              effectiveGroup = myGroup ? myGroup.id : fetchedGroups[0].id;
              setSelectedGroupId(effectiveGroup);
            }
          }

          if (fetchedGroups.length > 0 && effectiveGroup) {
            const grp = fetchedGroups.find((g) => g.id === effectiveGroup);
            setCurrentTableRows(grp ? grp.standings : res.standings);
          } else {
            setCurrentTableRows(res.standings);
          }
        } else if (Array.isArray(res)) {
          setGroups([]);
          setQualificationRules([]);
          setQualificationMeta(null);
          setCurrentTableRows(res);
        }

        // 2. Teams (Lọc đúng 16 đội của riêng bảng đó nếu có selectedGroupId)
        // Teams and leaderboards are independent; fetch them together.
        const [teamsData, scorers, assists, bestPlayers] = await Promise.all([
          competitionsApi.getTeams(currentComp.id, viewingCountryId, selectedGroupId || undefined),
          competitionsApi.getTopScorers(currentComp.id, viewingCountryId, 10, selectedGroupId || undefined),
          competitionsApi.getTopAssists(currentComp.id, viewingCountryId, 10, selectedGroupId || undefined),
          competitionsApi.getTopPlayers(currentComp.id, viewingCountryId, 10, selectedGroupId || undefined),
        ]);
        if (requestId !== leagueRequestId.current) return;
        setTeams(Array.isArray(teamsData) ? teamsData : []);
        setTopScorers(Array.isArray(scorers) ? scorers : []);
        setTopAssists(Array.isArray(assists) ? assists : []);
        setTopPlayers(Array.isArray(bestPlayers) ? bestPlayers : []);

      } catch (err) {
        if (requestId !== leagueRequestId.current) return;
        console.error('Failed to load league standings/teams/stats:', err);
      } finally {
        if (requestId === leagueRequestId.current) setLoading(false);
      }
    };

    loadLeagueData();
  }, [currentComp?.id, viewingCountryId, selectedGroupId, currentClubId]);

  // Switch Tier
  const handleSwitchTier = (tierNum: number) => {
    setCurrentTier(tierNum);
    setSelectedGroupId(''); // Reset group khi đổi tier
    const nextCompetition = domesticComps.find((competition) => competition.tier === tierNum);
    if (nextCompetition) setCurrentComp(nextCompetition);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('tier', tierNum.toString());
      return next;
    });
  };

  // Switch Group
  const handleSwitchGroup = (groupId: string) => {
    setSelectedGroupId(groupId);
  };

  // Current country info
  const viewingCountry = countries.find((c) => c.id === viewingCountryId);
  const viewingCountryName = viewingCountry?.name || currentComp?.country?.name || 'Vietnam';
  const myClubTier = domesticComps.find((c) => c.id.toString() === clubCompId)?.tier;
  const isMyClubInCurrentTable = currentTableRows.some((s: any) => {
    const cId = s.club?.id || s.club_id;
    return cId && cId.toString() === currentClubId;
  });

  return (
    <div className="standings-page" style={{ padding: '1.5rem', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Country banner bar */}
      <div
        className="card"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '1rem',
          padding: '0.75rem 1.25rem',
          backgroundColor: 'var(--game-input)',
          border: '1px solid var(--game-line)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Globe size={18} color="var(--game-accent)" />
          <span style={{ fontSize: '0.9rem', color: 'var(--game-text)' }}>
            {t('standings.viewing_country', 'Quốc gia:')}{' '}
            <strong style={{ color: 'var(--game-ink)' }}>{viewingCountryName}</strong>
          </span>
          {viewingCountryId !== userClubCountryId && (
            <span
              style={{
                fontSize: '0.75rem',
                padding: '2px 8px',
                borderRadius: '12px',
                backgroundColor: 'var(--game-accent-soft)', color: 'var(--game-accent)',
                fontWeight: 600,
              }}
            >
              {t('standings.other_countries', 'Quốc Gia Khác')}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {viewingCountryId !== userClubCountryId && (
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => {
                setSearchParams((prev) => {
                  const next = new URLSearchParams(prev);
                  next.delete('countryId');
                  return next;
                });
              }}
              style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', padding: '5px 10px' }}
            >
              <RotateCcw size={14} />
              <span>{t('standings.back_my_league', 'Về Nước Tôi')}</span>
            </button>
          )}

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowCountryModal(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.82rem',
              padding: '5px 12px',
              backgroundColor: 'var(--game-green-strong)',
              borderColor: 'var(--game-success)',
            }}
          >
            <Globe size={14} />
            <span>{t('standings.select_country', 'Đổi Quốc Gia')} ({countries.length || 96})</span>
          </button>
        </div>
      </div>

      {/* HEADER CARD: Khoanh đỏ 1 (Tên giải + format) & Khoanh đỏ 2 (3 Tabs) */}
      <div className="card" style={{ marginBottom: '1.25rem', padding: '1.25rem 1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          
          {/* KHOANH ĐỎ 1: Tên Giải Đấu + Badge Thể Thức */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '1.35rem', fontWeight: 800, color: 'var(--game-ink)', margin: 0 }}>
              <Trophy size={24} color="var(--game-accent)" />
              <span>{currentComp?.displayName || currentComp?.name
                ? comp(currentComp?.displayName || currentComp?.name || '')
                : t('standings.league_tier_fallback', { country: viewingCountryName, tier: currentTier })}</span>
            </h2>

            {/* Badge Thể Thức */}
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 10px',
                borderRadius: '20px',
                fontSize: '0.78rem',
                fontWeight: 700,
                backgroundColor: 'var(--game-accent-soft)',
                color: 'var(--game-accent)',
                border: '1px solid var(--game-green-line)',
              }}
            >
              <Trophy size={14} />
              <span>{t('standings.format_league_long', 'Vòng tròn tính điểm (League)')}</span>
            </span>
          </div>

          {/* KHOANH ĐỎ 2: BỘ TABS (Bảng Xếp Hạng, Lịch Đấu Vòng Này, Lịch Sử, Đội Bóng, Thống Kê) */}
          <div style={{ display: 'flex', flexWrap: 'wrap', background: 'var(--game-raised)', padding: '4px', borderRadius: '10px', gap: '4px' }}>
            <button
              type="button"
              style={{
                borderRadius: '8px',
                padding: '7px 14px',
                fontSize: '0.86rem',
                fontWeight: 700,
                border: 'none',
                cursor: 'pointer',
                backgroundColor: activeTab === 'table' ? 'var(--game-green-strong)' : 'transparent',
                color: activeTab === 'table' ? 'var(--game-on-color)' : 'var(--game-muted)',
                transition: 'all 0.2s',
              }}
              onClick={() => setActiveTab('table')}
            >
              {t('standings.tab_table', 'League Table')}
            </button>

            <button
              type="button"
              style={{
                borderRadius: '8px',
                padding: '7px 14px',
                fontSize: '0.86rem',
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

            <button
              type="button"
              style={{
                borderRadius: '8px',
                padding: '7px 14px',
                fontSize: '0.86rem',
                fontWeight: 700,
                border: 'none',
                cursor: 'pointer',
                backgroundColor: activeTab === 'teams' ? 'var(--game-green-strong)' : 'transparent',
                color: activeTab === 'teams' ? 'var(--game-on-color)' : 'var(--game-muted)',
                transition: 'all 0.2s',
              }}
              onClick={() => setActiveTab('teams')}
            >
              {t('standings.tab_teams', 'Teams Directory')} ({teams.length || 16})
            </button>

            <button
              type="button"
              style={{
                borderRadius: '8px',
                padding: '7px 14px',
                fontSize: '0.86rem',
                fontWeight: 700,
                border: 'none',
                cursor: 'pointer',
                backgroundColor: activeTab === 'stats' ? 'var(--game-green-strong)' : 'transparent',
                color: activeTab === 'stats' ? 'var(--game-on-color)' : 'var(--game-muted)',
                transition: 'all 0.2s',
              }}
              onClick={() => setActiveTab('stats')}
            >
              {t('standings.player_stats_tab', 'Player Statistics')}
            </button>

            <button
              type="button"
              style={{
                borderRadius: '8px',
                padding: '7px 14px',
                fontSize: '0.86rem',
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
                fontSize: '0.86rem',
                fontWeight: 700,
                border: 'none',
                cursor: 'pointer',
                backgroundColor: activeTab === 'transfers' ? 'var(--game-green-strong)' : 'transparent',
                color: activeTab === 'transfers' ? 'var(--game-on-color)' : 'var(--game-muted)',
                transition: 'all 0.2s',
              }}
              onClick={() => setActiveTab('transfers')}
            >
              {t('standings.tab_transfers', 'Chuyển Nhượng')}
            </button>

            <button
              type="button"
              style={{
                borderRadius: '8px',
                padding: '7px 14px',
                fontSize: '0.86rem',
                fontWeight: 700,
                border: 'none',
                cursor: 'pointer',
                backgroundColor: activeTab === 'managers' ? 'var(--game-green-strong)' : 'transparent',
                color: activeTab === 'managers' ? 'var(--game-on-color)' : 'var(--game-muted)',
                transition: 'all 0.2s',
              }}
              onClick={() => setActiveTab('managers')}
            >
              {t('standings.tab_managers', 'HLV Trưởng')}
            </button>
            <button
              type="button"
              style={{
                borderRadius: '8px',
                padding: '7px 14px',
                fontSize: '0.86rem',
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

        {/* KHOANH ĐỎ 3: TIER NAVIGATION (Promote / Relegate & 4 nút Tier) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginTop: '1.25rem',
            paddingTop: '1rem',
            borderTop: '1px solid var(--game-line)',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--game-accent)', letterSpacing: '0.5px' }}>
              {t('standings.tier_nav')}
            </span>

            {/* Nút Thăng Hạng (Promote) */}
            <button
              type="button"
              disabled={currentTier <= 1}
              onClick={() => handleSwitchTier(currentTier - 1)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '4px 10px',
                fontSize: '0.8rem',
                fontWeight: 600,
                borderRadius: '6px',
                border: '1px solid var(--game-line-strong)',
                backgroundColor: currentTier <= 1 ? 'var(--game-input)' : 'var(--game-surface)',
                color: currentTier <= 1 ? 'var(--game-dim)' : 'var(--game-ink)',
                cursor: currentTier <= 1 ? 'not-allowed' : 'pointer',
              }}
            >
              <ChevronUp size={14} />
              <span>{t('standings.promote')}</span>
            </button>

            {/* Nút Xuống Hạng (Relegate) */}
            <button
              type="button"
              disabled={currentTier >= 4}
              onClick={() => handleSwitchTier(currentTier + 1)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '4px 10px',
                fontSize: '0.8rem',
                fontWeight: 600,
                borderRadius: '6px',
                border: '1px solid var(--game-line-strong)',
                backgroundColor: currentTier >= 4 ? 'var(--game-input)' : 'var(--game-surface)',
                color: currentTier >= 4 ? 'var(--game-dim)' : 'var(--game-ink)',
                cursor: currentTier >= 4 ? 'not-allowed' : 'pointer',
              }}
            >
              <ChevronDown size={14} />
              <span>{t('standings.relegate_tier', { tier: currentTier + 1 })}</span>
            </button>
          </div>

        </div>

        {/* KHOANH ĐỎ 4: THANH CHỌN BẢNG (Group: Main Table hoặc Bảng A, B, C...) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            marginTop: '0.85rem',
            paddingTop: '0.85rem',
            borderTop: '1px dashed var(--game-line)',
            flexWrap: 'wrap',
          }}
        >
          <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--game-text)' }}>
            {t('standings.group')}:
          </span>

          {groups.length === 0 ? (
            <button
              type="button"
              style={{
                padding: '4px 12px',
                borderRadius: '6px',
                fontSize: '0.8rem',
                fontWeight: 700,
                border: 'none',
                backgroundColor: 'var(--game-green-strong)',
                color: 'var(--game-on-color)',
              }}
            >
              {t('standings.main_table')}
            </button>
          ) : (
            groups.map((grp) => {
              const isSelected = selectedGroupId === grp.id;
              const hasMyClub = grp.standings?.some((s: any) => {
                const cId = s.club?.id || s.club_id;
                return cId && cId.toString() === currentClubId;
              });

              return (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => handleSwitchGroup(grp.id)}
                  style={{
                    padding: '5px 14px',
                    borderRadius: '8px',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    border: isSelected
                      ? '1.5px solid var(--game-success)'
                      : hasMyClub
                      ? '1.5px solid var(--game-gold)'
                      : '1px solid var(--game-line-strong)',
                    backgroundColor: isSelected
                      ? 'var(--game-green-strong)'
                      : hasMyClub
                      ? 'var(--game-gold-soft)'
                      : 'var(--game-surface)',
                    color: isSelected
                      ? 'var(--game-on-color)'
                      : hasMyClub
                      ? 'var(--game-gold)'
                      : 'var(--game-text)',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow: hasMyClub ? '0 2px 6px rgba(234, 179, 8, 0.2)' : 'none',
                  }}
                  title={hasMyClub ? t('standings.your_group_title') : undefined}
                >
                  {hasMyClub && <span>⭐</span>}
                  <span>{group(grp.name)}</span>
                  {hasMyClub && (
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        padding: '1px 5px',
                        borderRadius: '4px',
                        backgroundColor: isSelected ? 'rgba(255,255,255,0.25)' : 'var(--game-gold-soft)',
                        color: isSelected ? 'var(--game-on-color)' : 'var(--game-gold)',
                      }}
                    >
                      {t('standings.your_group')}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Banner xác nhận bảng đấu của CLB người dùng */}
      {activeTab === 'table' && isMyClubInCurrentTable && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 16px',
            backgroundColor: 'var(--game-accent-soft)',
            border: '1.5px solid var(--game-green-line)',
            borderRadius: '12px',
            marginBottom: '1rem',
            color: 'var(--game-accent)',
            fontSize: '0.88rem',
            boxShadow: '0 2px 8px rgba(34, 197, 94, 0.08)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '1.25rem' }}>⭐</span>
            <span>
              {t('standings.your_club_in_group_before')}<strong>{currentClub?.name}</strong>{t('standings.your_club_in_group_after')}
            </span>
          </div>
          <span
            style={{
              fontSize: '0.75rem',
              fontWeight: 800,
              padding: '3px 10px',
              borderRadius: '20px',
              backgroundColor: 'var(--game-green-strong)',
              color: 'var(--game-on-color)',
              letterSpacing: '0.5px',
            }}
          >
            {t('standings.your_club_here')}
          </span>
        </div>
      )}

      {/* NỘI DUNG CHÍNH THEO TỪNG TAB */}
      {loading && currentTableRows.length === 0 ? (
        <div className="card text-center" style={{ padding: '3rem' }}>
          <p style={{ color: 'var(--game-muted)', fontWeight: 600 }}>{t('standings.loading_comp', 'Đang tải dữ liệu giải đấu...')}</p>
        </div>
      ) : activeTab === 'table' ? (
        <LeagueStandingsTable
          currentTableRows={currentTableRows}
          currentClubId={currentClubId}
          currentTier={currentTier}
          qualificationRules={qualificationRules}
          qualificationMeta={qualificationMeta}
        />
      ) : activeTab === 'fixtures' && currentComp ? (
        <CompetitionFixturesTab
          competitionId={currentComp.id}
          countryId={viewingCountryId}
          groupId={selectedGroupId || undefined}
          currentClubId={currentClubId}
        />
      ) : activeTab === 'history' && currentComp ? (
        <CompetitionHistoryTab
          competitionId={currentComp.id}
          countryId={viewingCountryId}
          currentClubId={currentClubId}
        />
      ) : activeTab === 'transfers' && currentComp ? (
        <LeagueTransfersTab
          competitionId={currentComp.id}
          countryId={viewingCountryId}
          groupId={selectedGroupId || undefined}
          currentClubId={currentClubId}
        />
      ) : activeTab === 'managers' && currentComp ? (
        <LeagueManagersTab
          competitionId={currentComp.id}
          countryId={viewingCountryId}
          groupId={selectedGroupId || undefined}
          currentClubId={currentClubId}
        />
      ) : activeTab === 'teams' ? (
        <TeamsListView
          teams={teams}
          currentClubId={currentClubId}
        />
      ) : activeTab === 'awards' && currentComp ? (
        <CompetitionAwardsTab
          competitionId={currentComp.id}
          countryId={viewingCountryId}
        />
      ) : (
        <LeagueStatsView
          topScorers={topScorers}
          topAssists={topAssists}
          topPlayers={topPlayers}
        />
      )}

      {/* Country Modal */}
      {showCountryModal && (
        <CountrySelectModal
          isOpen={showCountryModal}
          onClose={() => setShowCountryModal(false)}
          onSelectCountry={(c) => {
            setShowCountryModal(false);
            setSearchParams((prev) => {
              const next = new URLSearchParams(prev);
              next.set('countryId', c.id);
              return next;
            });
          }}
          viewingCountryId={viewingCountryId}
          allCountries={countries}
          loading={false}
        />
      )}
    </div>
  );
};

export default LeagueView;
