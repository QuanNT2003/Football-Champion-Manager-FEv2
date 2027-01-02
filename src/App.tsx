const MatchDetailView = lazy(() => import('./components/MatchDetailView').then(module => ({ default: module.MatchDetailView })));
import { useState, useEffect, useCallback, useRef, lazy } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { Club, Player, TimelineData, User } from './types';
import { clubsApi } from './services/clubs.service';
import { playersApi } from './services/players.service';
import { PLAYER_PROFILE_UPDATED, type PlayerEditResult } from './services/player-edit.service';
import { CLUB_BALANCE_UPDATED, type ClubBalanceUpdate } from './utils/financeEvents';
import { GAME_TOAST_EVENT, type GameToastPayload, type GameToastVariant } from './utils/gameToast';
import { gameWorldApi } from './services/gameWorld.service';
import { authApi } from './services/auth.service';

import { GameLayout } from './layouts/GameLayout';
import { AuthScreen } from './components/AuthScreen';
import { ClubOnboardingScreen } from './components/ClubOnboardingScreen';
import { DashboardView } from './components/DashboardView';
import { Loader2 } from 'lucide-react';
import { useTranslation } from './i18n';

const AcademyView = lazy(() => import('./components/AcademyView').then(module => ({ default: module.AcademyView })));
const ScoutingView = lazy(() => import('./components/ScoutingView').then(module => ({ default: module.ScoutingView })));
const SquadView = lazy(() => import('./components/SquadView').then(module => ({ default: module.SquadView })));
const TacticsView = lazy(() => import('./components/TacticsView').then(module => ({ default: module.TacticsView })));
const MatchCenterView = lazy(() => import('./components/MatchCenterView').then(module => ({ default: module.MatchCenterView })));
const TransfersView = lazy(() => import('./components/TransfersView').then(module => ({ default: module.TransfersView })));
const ClubTransfersView = lazy(() => import('./components/transfers/ClubTransfersView').then(module => ({ default: module.ClubTransfersView })));
const FacilitiesView = lazy(() => import('./components/FacilitiesView').then(module => ({ default: module.FacilitiesView })));
const FinancesView = lazy(() => import('./components/FinancesView').then(module => ({ default: module.FinancesView })));
const WalletView = lazy(() => import('./components/WalletView').then(module => ({ default: module.WalletView })));
const TrainingView = lazy(() => import('./components/TrainingView').then(module => ({ default: module.TrainingView })));
const LeagueView = lazy(() => import('./components/standings/LeagueView').then(module => ({ default: module.LeagueView })));
const KnockoutCupView = lazy(() => import('./components/standings/KnockoutCupView').then(module => ({ default: module.KnockoutCupView })));
const GroupKnockoutView = lazy(() => import('./components/standings/GroupKnockoutView').then(module => ({ default: module.GroupKnockoutView })));
const AwardsView = lazy(() => import('./components/awards/AwardsView').then(module => ({ default: module.AwardsView })));
const TrophiesView = lazy(() => import('./components/trophies').then(module => ({ default: module.TrophiesView })));
const ClubStaffView = lazy(() => import('./components/ClubStaffView').then(module => ({ default: module.ClubStaffView })));
const ClubDetailView = lazy(() => import('./components/ClubDetailView').then(module => ({ default: module.ClubDetailView })));

export function App() {
  const { t } = useTranslation();
  const navigate = useNavigate();


  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<User | null>(() => authApi.getCurrentUser());
  const [club, setClub] = useState<Club | null>(() => authApi.getCurrentClub());
  const [timeline, setTimeline] = useState<TimelineData | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [globalNotification, setGlobalNotification] = useState<GameToastPayload | null>(null);
  const notificationTimerRef = useRef<number | null>(null);

  const showGlobalNotification = useCallback((message: string, variant: GameToastVariant = 'success') => {
    if (notificationTimerRef.current) {
      window.clearTimeout(notificationTimerRef.current);
    }
    setGlobalNotification({ message, variant });
    notificationTimerRef.current = window.setTimeout(() => {
      setGlobalNotification(null);
      notificationTimerRef.current = null;
    }, 4000);
  }, []);

  useEffect(() => {
    const updateBalances = (event: Event) => {
      const balance = (event as CustomEvent<ClubBalanceUpdate>).detail;
      setClub(current => current?.id === balance.clubId ? {
        ...current,
        finances: current.finances ? { cash: balance.cash, gold: balance.gold } : current.finances,
        financial_accounts: current.financial_accounts?.map(account => ({ ...account, cash_balance: balance.cash, gold_balance: balance.gold })),
      } : current);
    };
    const updateGold = (event: Event) => {
      const result = (event as CustomEvent<PlayerEditResult>).detail;
      setClub(current => current?.id === result.player.club_id ? {
        ...current,
        finances: current.finances ? { ...current.finances, gold: result.gold } : current.finances,
        financial_accounts: current.financial_accounts?.map(account => ({ ...account, gold_balance: result.gold })),
      } : current);
    };
    const onGameToast = (event: Event) => {
      const detail = (event as CustomEvent<GameToastPayload>).detail;
      if (detail?.message) showGlobalNotification(detail.message, detail.variant || 'success');
    };
    window.addEventListener(PLAYER_PROFILE_UPDATED, updateGold);
    window.addEventListener(CLUB_BALANCE_UPDATED, updateBalances);
    window.addEventListener(GAME_TOAST_EVENT, onGameToast);
    return () => {
      window.removeEventListener(PLAYER_PROFILE_UPDATED, updateGold);
      window.removeEventListener(CLUB_BALANCE_UPDATED, updateBalances);
      window.removeEventListener(GAME_TOAST_EVENT, onGameToast);
      if (notificationTimerRef.current) window.clearTimeout(notificationTimerRef.current);
    };
  }, [showGlobalNotification]);

  const loadClubSquad = async (clubId: string) => {
    try {
      const squad = await playersApi.getClubSquad(clubId);
      setPlayers(Array.isArray(squad) ? squad : []);
    } catch (err) {
      console.error('Failed to load squad:', err);
    }
  };

  const checkAuthState = useCallback(async () => {
    setIsLoading(true);
    const token = localStorage.getItem('fc_token');

    if (!token) {
      setUser(null);
      setClub(null);
      setIsLoading(false);
      return;
    }

    try {
      // 1. Verify User Profile
      const profile = await authApi.getProfile().catch(() => null);
      if (!profile) {
        authApi.logout();
        setUser(null);
        setClub(null);
        setIsLoading(false);
        return;
      }
      setUser(profile);
      localStorage.setItem('fc_user', JSON.stringify(profile));

      // 2. Load Timeline
      gameWorldApi.getTimeline('1').then((tl) => {
        if (tl) setTimeline(tl);
      }).catch(() => null);

      // 3. Check if user owns a club
      const myClub = await clubsApi.getMyClub().catch(() => null);
      if (!myClub || !myClub.id) {
        setClub(null);
        localStorage.removeItem('fc_club');
        setIsLoading(false);
        return;
      }

      setClub(myClub);
      localStorage.setItem('fc_club', JSON.stringify(myClub));
      await loadClubSquad(myClub.id);
      setIsLoading(false);
    } catch (err) {
      console.error('Error during auth verification:', err);
      authApi.logout();
      setUser(null);
      setClub(null);
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuthState();
  }, [checkAuthState]);

  const handleLogout = () => {
    authApi.logout();
    setUser(null);
    setClub(null);
    setPlayers([]);
    setSelectedPlayer(null);
    setTimeline(null);
    navigate('/login');
  };

  const handleClubClaimed = (newClub: Club) => {
    setClub(newClub);
    localStorage.setItem('fc_club', JSON.stringify(newClub));
    loadClubSquad(newClub.id);
    navigate('/dashboard');
  };

  const refreshClubData = async () => {
    if (!club) return;
    try {
      const updated = await clubsApi.getClubById(club.id);
      setClub(updated);
      localStorage.setItem('fc_club', JSON.stringify(updated));
      loadClubSquad(club.id);
    } catch (err) {
      console.error('Failed to refresh club:', err);
    }
  };

  const handleUpgradeFacility = async (facilityId: string) => {
    if (!club) return;
    await clubsApi.upgradeFacility(club.id, facilityId);
    showGlobalNotification(t('app.upgrade_success', 'Cơ sở vật chất đã bắt đầu nâng cấp thành công!'), 'success');
    await refreshClubData();
  };

  const handleUpgradeStadium = async () => {
    if (!club) return;
    await clubsApi.upgradeStadium(club.id);
    showGlobalNotification(t('facilities.stadium_started'), 'success');
    await refreshClubData();
  };

  const handleUpdateTransferListing = async (
    playerId: string,
    isTransfer: boolean,
    isLoan: boolean,
    price?: number
  ) => {
    try {
      await playersApi.updateTransferListing(playerId, isTransfer, isLoan, price);
      showGlobalNotification(t('app.market_status_updated', 'Cập nhật trạng thái thị trường chuyển nhượng thành công!'), 'success');
      if (club) loadClubSquad(club.id);
    } catch (err: any) {
      showGlobalNotification(err.response?.data?.message || t('app.market_update_failed', 'Không thể cập nhật danh sách chuyển nhượng'), 'error');
    }
  };

  if (isLoading) {
    return (
      <div className="app-loading-screen-hud">
        <div className="loading-card-hud">
          <div className="loading-crest-hex">⚽</div>
          <h2>FOOTBALL CHAMPION MANAGER</h2>
          <div className="loading-spinner-row">
            <Loader2 className="spinner-icon-hud" size={24} />
            <span>{t('app.syncing_data', 'Đang đồng bộ dữ liệu Match Engine & HLV...')}</span>
          </div>
        </div>
      </div>
    );
  }

  const cashBalance = club?.financial_accounts?.[0]?.cash_balance ?? club?.finances?.cash ?? 1500000;

  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route
        path="/login"
        element={
          user && club ? (
            <Navigate to="/dashboard" replace />
          ) : user && !club ? (
            <Navigate to="/onboarding" replace />
          ) : (
            <AuthScreen onAuthSuccess={checkAuthState} defaultMode="login" />
          )
        }
      />
      <Route
        path="/register"
        element={
          user && club ? (
            <Navigate to="/dashboard" replace />
          ) : user && !club ? (
            <Navigate to="/onboarding" replace />
          ) : (
            <AuthScreen onAuthSuccess={checkAuthState} defaultMode="register" />
          )
        }
      />

      {/* Onboarding Room Route */}
      <Route
        path="/onboarding"
        element={
          !user ? (
            <Navigate to="/login" replace />
          ) : club ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <ClubOnboardingScreen
              user={user}
              onClubClaimed={handleClubClaimed}
              onLogout={handleLogout}
            />
          )
        }
      />

      {/* Main Game Layout & Nested Routes */}
      <Route
        element={
          !user ? (
            <Navigate to="/login" replace />
          ) : !club ? (
            <Navigate to="/onboarding" replace />
          ) : (
            <GameLayout
              club={club}
              user={user}
              timeline={timeline}
              players={players}
              selectedPlayer={selectedPlayer}
              globalNotification={globalNotification}
              onLogout={handleLogout}
              loadClubSquad={loadClubSquad}
              setSelectedPlayer={setSelectedPlayer}
            />
          )
        }
      >
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route
          path="/dashboard"
          element={
            club && <DashboardView club={club} squadCount={players.length} onMatchSimulated={refreshClubData} />
          }
        />
        <Route
          path="/squad"
          element={
            <SquadView
              club={club}
              onUpdateTransferListing={handleUpdateTransferListing}
              players={players}
              onSelectPlayer={setSelectedPlayer}
              onRefreshSquad={refreshClubData}
            />
          }
        />
        <Route
          path="/academy"
          element={club && <AcademyView key={`${club.id}:${timeline?.season?.id ?? ''}`} clubId={club.id} seasonId={timeline?.season?.id} onSelectPlayer={setSelectedPlayer} onSquadChanged={refreshClubData} />}
        />
        <Route path="/scouting" element={club && <ScoutingView key={club.id} clubId={club.id} onSelectPlayer={setSelectedPlayer} />} />
        <Route
          path="/staff"
          element={
            <ClubStaffView
              clubId={club?.id || '1'}
              cashBalance={cashBalance}
              onBudgetChanged={refreshClubData}
              onNavigateToMarket={() => navigate('/transfers?tab=staff')}
            />
          }
        />
        <Route
          path="/tactics"
          element={
            <TacticsView
              club={club}
              players={players}
            />
          }
        />
        <Route path="/matches/:id" element={<MatchDetailView onMatchSimulated={refreshClubData} />} />
        <Route
          path="/matches"
          element={
            <MatchCenterView
              club={club}
              timeline={timeline}
              onMatchSimulated={refreshClubData}
            />
          }
        />
        <Route
          path="/transfers"
          element={
            <TransfersView
              currentClubId={club?.id || '1'}
              cashBalance={cashBalance}
              timeline={timeline}
              onRefreshFinance={refreshClubData}
            />
          }
        />
        <Route
          path="/club/transfers"
          element={
            <ClubTransfersView
              currentClubId={club?.id || '1'}
              cashBalance={cashBalance}
              players={players}
              season={timeline?.season}
              onRefreshFinance={refreshClubData}
            />
          }
        />
        <Route
          path="/facilities"
          element={
            <FacilitiesView
              onUpgradeFacility={handleUpgradeFacility}
              onUpgradeStadium={handleUpgradeStadium}
              onRefresh={refreshClubData}
              club={club}
            />
          }
        />
        <Route
          path="/finances"
          element={
            <FinancesView key={club?.id}
              currentClubId={club?.id || '1'}
              onRefreshBalance={refreshClubData}
            />
          }
        />
        <Route path="/wallet" element={club && <WalletView key={club.id} currentClubId={club.id} onRefreshBalance={refreshClubData} />} />
        <Route
          path="/training"
          element={
            <TrainingView
              currentClubId={club?.id || '1'}
              onSquadChanged={refreshClubData}
            />
          }
        />
        <Route path="/competitions/league" element={<LeagueView />} />
        <Route path="/competitions/cup" element={<KnockoutCupView />} />
        <Route path="/competitions/youth" element={<GroupKnockoutView />} />
        <Route path="/competitions/continental" element={<GroupKnockoutView />} />
        <Route path="/competitions/international" element={<GroupKnockoutView />} />
        <Route path="/competitions/awards" element={<AwardsView />} />
        <Route path="/standings" element={<LeagueView />} />
        <Route
          path="/trophies"
          element={
            <TrophiesView
              club={club}
              currentClubId={club?.id || '1'}
            />
          }
        />
        <Route path="/clubs/:id" element={<ClubDetailView onMatchSimulated={refreshClubData} />} />
      </Route>

      {/* Fallback Catch-all Route */}
      <Route
        path="*"
        element={
          <Navigate
            to={user && club ? '/dashboard' : user ? '/onboarding' : '/login'}
            replace
          />
        }
      />
    </Routes>
  );
}

export default App;
