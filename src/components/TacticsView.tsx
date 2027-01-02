import { PlayerDetailModal } from './player/PlayerDetailModal';
import { PlayerAvailabilityBadges } from './common/PlayerAvailabilityBadges';
import { useTranslation } from '../i18n';
import { PlayerAvatar } from './common/PlayerAvatar';
import { StaffAvatar } from './common/StaffAvatar';
import { getFacepackUrl } from '../utils/formatters';
import React, { useState, useEffect, useMemo } from 'react';
import { Club, Formation, FormationPosition, Player } from '../types';
import { tacticsApi } from '../services/tactics.service';
import { transfersApi } from '../services/transfers.service';
import { PlayStyleIcon } from './tactics/PlayStyleIcon';
import { PlayerFitnessRing } from './tactics/PlayerFitnessRing';
import { useLineupDrag } from './tactics/useLineupDrag';
import { locationKey, moveLineupPlayer, type LineupLocation } from '../utils/lineupMove';
import { DEFAULT_POSITION_ROLE, landscapeCoordinates, nextPlayerDuty, nextPlayerRole, readPositionRoles, remapPositionRoles, tacticalPlayerName, type PositionRoles } from '../utils/tacticalRoles';
import { evaluateSquadLimits } from '../utils/squadLimits';
import { getSquadFitness } from '../utils/squadSorting';
import { evaluateSlotSuitability, type SlotSuitability } from '../utils/positionSuitability';
import './TacticsView.css';
import {
  Sliders,
  Save,
  Compass,
  CheckCircle2,
  Zap,
  X,
  UserX,
  Shield,
  Sparkles,
  Trophy,
  Loader2,
  Info,
  Award,
  Flame,
  AlertCircle,
  Plus,
  Users,
  ArrowUp,
  ArrowDown,
  Minus,
} from 'lucide-react';

interface Props {
  club: Club | null;
  players: Player[];
  formations?: Formation[];
  onSaveTactics?: (tacticData: any) => void;
}

const getPlayerOvr = (p: any): number => {
  if (!p) return 50;
  return p.overall_rating ?? p.ovr ?? 50;
};

const getPlayerPos = (p: any): string => {
  if (!p) return '';
  if (typeof p.position === 'string') return p.position;
  return p.position?.code || p.player_positions?.[0]?.position?.code || '';
};

// Kiểu dữ liệu cho mục đang được chọn để hoán đổi
type SwapTarget =
  | { type: 'STARTER'; slotId: string; player: Player | null }
  | { type: 'BENCH'; index: number; player: Player | null }
  | { type: 'RESERVE'; player: Player };

export const TacticsView: React.FC<Props> = ({
  club,
  players = [],
  formations: initialFormations,
  onSaveTactics,
}) => {
  const { t } = useTranslation();
  const [inspectedPlayer, setInspectedPlayer] = useState<Player | null>(null);
  const rosterById = useMemo(() => new Map(players.map(player => [String(player.id), player])), [players]);

  const formatDateTime = (dateStr?: string) => {
    if (!dateStr) return t('tactics.not_saved', 'Chưa lưu');
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return new Intl.DateTimeFormat('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(d);
  };

  const [formations, setFormations] = useState<Formation[]>(initialFormations || []);
  const [selectedFormationId, setSelectedFormationId] = useState<string>('1');
  const [mentality, setMentality] = useState<string>('BALANCED');
  const [tempo, setTempo] = useState<number>(55);
  const [pressing, setPressing] = useState<number>(55);
  const [defensiveLine, setDefensiveLine] = useState<number>(50);
  const [passingStyle, setPassingStyle] = useState<string>('MIXED');
  const [headCoach, setHeadCoach] = useState<any>(null);

  // Saved DB state
  const [savedTacticInfo, setSavedTacticInfo] = useState<{
    id?: string;
    name?: string;
    updatedAt?: string;
    formationId?: string;
  } | null>(null);

  // Track if user has unsaved modifications
  const [isModified, setIsModified] = useState<boolean>(false);
  const [initialLoaded, setInitialLoaded] = useState<boolean>(false);

  // Lineup assignment map: formation_position_id -> Player (11 đá chính)
  const [lineupMap, setLineupMap] = useState<Record<string, Player | null>>({});
  const [positionRoles, setPositionRoles] = useState<PositionRoles>({});
  const [rolesMode, setRolesMode] = useState(false);
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [dutyDirections, setDutyDirections] = useState<Record<string, 1 | -1>>({});

  // 9 slot ghế dự bị (SUB 1 .. SUB 9)
  const [substitutes, setSubstitutes] = useState<(Player | null)[]>(() => Array(9).fill(null));

  // Tuyến đội đang xem/chỉnh sửa: 'FIRST_TEAM' (Đội 1) hoặc 'YOUTH_U21' (Đội trẻ U21)
  const [activeSquadTab, setActiveSquadTab] = useState<'FIRST_TEAM' | 'YOUTH_U21'>('FIRST_TEAM');

  // Lọc nghiêm ngặt chỉ cầu thủ thuộc đội đang chọn (Đội Một hoặc Đội Trẻ U21)
  const squadPlayers = useMemo(() => {
    return players.filter((p) => {
      if (activeSquadTab === 'FIRST_TEAM') {
        return !p.squad_type || p.squad_type === 'FIRST_TEAM';
      }
      return p.squad_type === 'YOUTH_U21';
    });
  }, [players, activeSquadTab]);

  const squadLimits = useMemo(() => evaluateSquadLimits(players, club), [players, club]);
  const firstTeamCount = squadLimits.firstTeamCount;
  const youthTeamCount = squadLimits.youthCount;
  const activeTabOverLimitMessage = activeSquadTab === 'FIRST_TEAM'
    ? (squadLimits.isFirstTeamOverLimit
        ? t('squad.tactics_over_limit_first', {
            count: squadLimits.firstTeamCount,
            limit: squadLimits.firstTeamLimit,
            over: squadLimits.firstTeamOverBy,
          })
        : null)
    : (squadLimits.isYouthOverLimit
        ? t('squad.tactics_over_limit_youth', {
            count: squadLimits.youthCount,
            limit: squadLimits.youthLimit,
            over: squadLimits.youthOverBy,
            level: squadLimits.academyLevel,
          })
        : null);

  // Mục đang được chọn để hoán đổi
  const [swapTarget, setSwapTarget] = useState<SwapTarget | null>(null);

  // Modals state
  const [showFormationModal, setShowFormationModal] = useState<boolean>(false);
  const [showTacticsModal, setShowTacticsModal] = useState<boolean>(false);

  // Loading & saving status
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [savedSuccess, setSavedSuccess] = useState<string>('');
  const [tacticsError, setTacticsError] = useState<string>('');

  // Load Formations and Saved Club Tactic from DB
  useEffect(() => {
    loadData();
  }, [club?.id]);

  const loadData = async () => {
    setLoading(true);
    try {
      // 1. Tải danh sách sơ đồ mẫu
      let formList = initialFormations || [];
      if (formList.length === 0) {
        const res = await tacticsApi.getFormations();
        formList = Array.isArray(res) ? res : (res as any)?.items || [];
        setFormations(formList);
      }

      // 2. Tải chiến thuật và đội hình lưu trực tiếp từ CSDL
      if (club?.id) {
        const tacticRes: any = await tacticsApi.getClubTactics(club.id, activeSquadTab);
        if (tacticRes) {
          const formId = tacticRes.formation_id ? tacticRes.formation_id.toString() : '1';
          setSelectedFormationId(formId);
          if (tacticRes.mentality) setMentality(tacticRes.mentality);
          if (tacticRes.tempo !== undefined) setTempo(Number(tacticRes.tempo));
          if (tacticRes.pressing_intensity !== undefined) setPressing(Number(tacticRes.pressing_intensity));
          if (tacticRes.defensive_line !== undefined) setDefensiveLine(Number(tacticRes.defensive_line));
          if (tacticRes.passing_style) setPassingStyle(tacticRes.passing_style);
          if (tacticRes.headCoach) {
            setHeadCoach(tacticRes.headCoach);
          } else if (club?.id) {
            transfersApi.getClubStaff(club.id).then((staffList) => {
              if (Array.isArray(staffList) && staffList.length > 0) {
                const coach = activeSquadTab === 'YOUTH_U21'
                  ? (staffList.find((s) => s.role === 'HEAD_COACH_YOUTH') || staffList.find((s) => s.role === 'ASSISTANT_COACH_YOUTH'))
                  : (staffList.find((s) => s.role === 'HEAD_COACH') || staffList.find((s) => s.role === 'ASSISTANT_COACH'));
                setHeadCoach(coach || null);
              }
            }).catch(() => {});
          }

          setSavedTacticInfo({
            id: tacticRes.id?.toString(),
            name: tacticRes.name || t('tactics.default_tactic_name', 'Đội hình chính'),
            updatedAt: tacticRes.updated_at,
            formationId: formId,
          });

          // Nạp 11 vị trí đá chính từ club_tactic_positions
          const savedPositions = tacticRes.club_tactic_positions || [];
          setPositionRoles(readPositionRoles(savedPositions));
          setDutyDirections({});
          setEditingSlotId(null);
          const newLineup: Record<string, Player | null> = {};

          savedPositions.forEach((pos: any) => {
            if (pos.formation_position_id && pos.players) {
              const p = pos.players;
              const matchInClub = players.find((pl) => pl.id.toString() === p.id.toString());
              const sqType = matchInClub?.squad_type || p.squad_type || (activeSquadTab === 'YOUTH_U21' ? 'YOUTH_U21' : 'FIRST_TEAM');
              const isCorrectSquad = activeSquadTab === 'FIRST_TEAM'
                ? (!sqType || sqType === 'FIRST_TEAM')
                : (sqType === 'YOUTH_U21');
              if (!isCorrectSquad) return;
              const enriched = matchInClub || {
                id: p.id.toString(),
                name: p.name || `${p.first_name || ''} ${p.last_name || ''}`.trim(),
                first_name: p.first_name,
                last_name: p.last_name,
                squad_number: p.squad_number,
                photo_url: p.photo_url || '/assets/players/default.png',
                age: p.age || 20,
                preferred_foot: p.preferred_foot || 'RIGHT',
                status: p.status || p.player_status,
                position: p.position || pos.formation_positions?.slot_code || 'MID',
                player_positions: p.player_positions,
                overall_rating: p.overall_rating ?? p.ovr ?? 60,
                ovr: p.ovr ?? p.overall_rating ?? 60,
                squad_type: sqType,
              };
              newLineup[pos.formation_position_id.toString()] = enriched as Player;
            }
          });
          setLineupMap(newLineup);

          // Nạp 9 ghế dự bị từ tacticRes.substitutes
          const loadedSubs: (Player | null)[] = Array(9).fill(null);
          if (tacticRes.substitutes && Array.isArray(tacticRes.substitutes)) {
            tacticRes.substitutes.forEach((sub: any, idx: number) => {
              const slotIdx = (sub.order_no && sub.order_no >= 1 && sub.order_no <= 9) ? sub.order_no - 1 : idx;
              if (slotIdx >= 0 && slotIdx < 9 && sub.players) {
              const p = sub.players;
              const matchInClub = players.find((pl) => pl.id.toString() === p.id.toString());
              const sqType = matchInClub?.squad_type || p.squad_type || (activeSquadTab === 'YOUTH_U21' ? 'YOUTH_U21' : 'FIRST_TEAM');
              const isCorrectSquad = activeSquadTab === 'FIRST_TEAM'
                ? (!sqType || sqType === 'FIRST_TEAM')
                : (sqType === 'YOUTH_U21');
              if (!isCorrectSquad) return;
              const enriched = matchInClub || {
                id: p.id.toString(),
                name: p.name || `${p.first_name || ''} ${p.last_name || ''}`.trim(),
                first_name: p.first_name,
                last_name: p.last_name,
                squad_number: p.squad_number,
                photo_url: p.photo_url || '/assets/players/default.png',
                age: p.age || 20,
                preferred_foot: p.preferred_foot || 'RIGHT',
                status: p.status || p.player_status,
                position: p.position || 'MID',
                player_positions: p.player_positions,
                overall_rating: p.overall_rating ?? p.ovr ?? 60,
                ovr: p.ovr ?? p.overall_rating ?? 60,
                squad_type: sqType,
              };
              loadedSubs[slotIdx] = enriched as Player;
            }
          });
        }
        setSubstitutes(loadedSubs);
          setIsModified(false);
        }
      }
    } catch (err) {
      console.error('Failed to load tactics:', err);
    } finally {
      setLoading(false);
    }
  };

  // Current selected formation object
  const currentFormation = useMemo(() => {
    return (
      formations.find((f) => f.id.toString() === selectedFormationId.toString()) ||
      formations[0] ||
      null
    );
  }, [formations, selectedFormationId]);

  // Starting XI slots
  const startingSlots = useMemo(() => {
    if (!currentFormation?.formation_positions) return [];
    return [...currentFormation.formation_positions].sort(
      (a, b) => (a.order_no || 0) - (b.order_no || 0)
    );
  }, [currentFormation]);

  // Set các ID cầu thủ đã đá chính
  const startingPlayerIds = useMemo(() => {
    const ids = new Set<string>();
    Object.values(lineupMap).forEach((p) => {
      if (p) ids.add(p.id.toString());
    });
    return ids;
  }, [lineupMap]);

  // Set các ID cầu thủ đang ngồi ghế dự bị
  const benchPlayerIds = useMemo(() => {
    const ids = new Set<string>();
    substitutes.forEach((p) => {
      if (p) ids.add(p.id.toString());
    });
    return ids;
  }, [substitutes]);

  // Danh sách cầu thủ ngoài danh sách đăng ký (Reserves)
  const reservePlayers = useMemo(() => squadPlayers.filter(
      (p) => !startingPlayerIds.has(p.id.toString()) && !benchPlayerIds.has(p.id.toString())
    ), [squadPlayers, startingPlayerIds, benchPlayerIds]);

  // Tự động điền vị trí đá chính nếu slot trống khi đổi formation hoặc nạp player
  useEffect(() => {
    if (!initialLoaded || !squadPlayers || squadPlayers.length === 0 || !currentFormation?.formation_positions) return;

    const positions = currentFormation.formation_positions;
    const currentAssignedIds = new Set<string>();
    Object.values(lineupMap).forEach((p) => {
      if (p) currentAssignedIds.add(p.id.toString());
    });

    const hasEmptySlot = positions.some((pos) => !lineupMap[pos.id.toString()]);
    if (hasEmptySlot) {
      const newLineup = { ...lineupMap };
      const availablePlayers = squadPlayers.filter((p) => !currentAssignedIds.has(p.id.toString()));

      positions.forEach((pos) => {
        if (!newLineup[pos.id.toString()]) {
          const match = availablePlayers.find(
            (p) => !currentAssignedIds.has(p.id.toString()) && getPlayerPos(p).toUpperCase() === pos.slot_code.toUpperCase()
          );
          if (match) {
            newLineup[pos.id.toString()] = match;
            currentAssignedIds.add(match.id.toString());
          } else {
            const nextPlayer = availablePlayers.find((p) => !currentAssignedIds.has(p.id.toString()));
            if (nextPlayer) {
              newLineup[pos.id.toString()] = nextPlayer;
              currentAssignedIds.add(nextPlayer.id.toString());
            }
          }
        }
      });
      setLineupMap(newLineup);
    }
  }, [squadPlayers, currentFormation]);

  // When user switches formation
  const handleFormationChange = (newFormationId: string, coachRoles?: PositionRoles) => {
    if (newFormationId === selectedFormationId) {
      if (coachRoles) {
        setPositionRoles(coachRoles);
        setDutyDirections({}); setEditingSlotId(null); setSwapTarget(null);
        setIsModified(true); setShowFormationModal(false);
      }
      return;
    }

    const newForm = formations.find((f) => f.id.toString() === newFormationId);
    if (!newForm?.formation_positions) {
      setSelectedFormationId(newFormationId);
      setIsModified(true);
      return;
    }

    const currentAssignedPlayers = Object.values(lineupMap).filter(Boolean) as Player[];
    const usedIds = new Set<string>();
    const newLineup: Record<string, Player | null> = {};

    newForm.formation_positions.forEach((fp) => {
      let chosen = currentAssignedPlayers.find(
        (p) => !usedIds.has(p.id.toString()) && getPlayerPos(p).toUpperCase() === fp.slot_code.toUpperCase()
      );
      if (!chosen) {
        chosen = currentAssignedPlayers.find((p) => !usedIds.has(p.id.toString()));
      }
      if (!chosen) {
        chosen = squadPlayers.find((p) => !usedIds.has(p.id.toString()));
      }
      if (chosen) {
        usedIds.add(chosen.id.toString());
        newLineup[fp.id.toString()] = chosen;
      }
    });

    setLineupMap(newLineup);
    setPositionRoles(coachRoles || remapPositionRoles(currentFormation?.formation_positions || [], newForm.formation_positions, positionRoles));
    setDutyDirections({});
    setEditingSlotId(null);
    setSelectedFormationId(newFormationId);
    setSwapTarget(null);
    setIsModified(true);
    setShowFormationModal(false);
  };

  // =========================================================================
  // LOGIC HOÁN ĐỔI & THAY NGƯỜI TOÀN DIỆN (SWAP & SUBSTITUTE ENGINE)
  // =========================================================================

  const applyLineupMove = (from: LineupLocation, to: LineupLocation) => {
    const next = moveLineupPlayer(lineupMap, substitutes, squadPlayers, startingSlots.map(slot => String(slot.id)), from, to);
    if (!next) return;
    setLineupMap(next.lineup);
    setSubstitutes(next.bench);
    setSwapTarget(null);
    setIsModified(true);
  };

  const keyboardLocation = (target: SwapTarget): LineupLocation => target.type === 'STARTER'
    ? { type: 'STARTER', slotId: target.slotId } : target.type === 'BENCH'
      ? { type: 'BENCH', index: target.index } : { type: 'RESERVE', playerId: String(target.player.id) };

  const selectForKeyboard = (target: SwapTarget) => {
    if (rolesMode || loading || saving) return;
    if (!swapTarget) { if (target.player) setSwapTarget(target); return; }
    const from = keyboardLocation(swapTarget), to = keyboardLocation(target);
    if (locationKey(from) === locationKey(to)) { setSwapTarget(null); return; }
    if (from.type === 'RESERVE' && to.type === 'RESERVE') { setSwapTarget(target); return; }
    applyLineupMove(from, to);
  };

  const handleStarterClick = (slotId: string) => {
    if (rolesMode) { cyclePositionDuty(slotId); setSwapTarget(null); return; }
    selectForKeyboard({ type: 'STARTER', slotId, player: lineupMap[slotId] || null });
  };
  const handleBenchClick = (index: number) => selectForKeyboard({ type: 'BENCH', index, player: substitutes[index] || null });
  const handleReserveClick = (player: Player) => selectForKeyboard({ type: 'RESERVE', player });

  // 4. Bỏ cầu thủ khỏi ghế dự bị (Gỡ về Reserves)
  const handleRemoveFromBench = (e: React.MouseEvent, index: number) => {
    e.stopPropagation();
    setSubstitutes((prev) => {
      const next = [...prev];
      next[index] = null;
      return next;
    });
    if (swapTarget?.type === 'BENCH' && swapTarget.index === index) {
      setSwapTarget(null);
    }
    setIsModified(true);
  };

  // 5. Thêm nhanh 1 cầu thủ ngoài danh sách vào ghế dự bị trống đầu tiên
  const handleQuickAddToBench = (e: React.MouseEvent, player: Player) => {
    e.stopPropagation();
    const emptyIndex = substitutes.findIndex((s) => s === null);
    if (emptyIndex === -1) {
      setTacticsError(t('tactics.sub_full_alert', 'Băng ghế dự bị đã đủ 9 cầu thủ! Hãy chọn một ghế để đổi chỗ.'));
      setTimeout(() => setTacticsError(''), 4000);
      return;
    }
    setSubstitutes((prev) => {
      const next = [...prev];
      next[emptyIndex] = player;
      return next;
    });
    setIsModified(true);
  };

  // 6. Tự động chọn 9 cầu thủ dự bị tối ưu nhất (Auto-pick Bench)
  const handleAutoPickBench = () => {
    const unassigned = squadPlayers.filter((p) => !startingPlayerIds.has(p.id.toString()));
    if (unassigned.length === 0) return;

    // Phân loại cầu thủ theo vị trí và sắp xếp theo OVR giảm dần
    const gks = unassigned
      .filter((p) => getPlayerPos(p).toUpperCase().includes('GK'))
      .sort((a, b) => getPlayerOvr(b) - getPlayerOvr(a));

    const defs = unassigned
      .filter((p) => {
        const code = getPlayerPos(p).toUpperCase();
        return code.includes('B') || code.includes('CB');
      })
      .sort((a, b) => getPlayerOvr(b) - getPlayerOvr(a));

    const mids = unassigned
      .filter((p) => {
        const code = getPlayerPos(p).toUpperCase();
        return code.includes('M') || code.includes('DM') || code.includes('AM');
      })
      .sort((a, b) => getPlayerOvr(b) - getPlayerOvr(a));

    const fwds = unassigned
      .filter((p) => {
        const code = getPlayerPos(p).toUpperCase();
        return code.includes('W') || code.includes('ST') || code.includes('CF');
      })
      .sort((a, b) => getPlayerOvr(b) - getPlayerOvr(a));

    const pickedIds = new Set<string>();
    const picked: Player[] = [];

    // Chọn: 1 GK, 3 DEF, 3 MID, 2 FWD = 9 cầu thủ
    const pickFromGroup = (group: Player[], count: number) => {
      for (const p of group) {
        if (picked.length >= 9) break;
        if (!pickedIds.has(p.id.toString()) && count > 0) {
          picked.push(p);
          pickedIds.add(p.id.toString());
          count--;
        }
      }
    };

    pickFromGroup(gks, 1);
    pickFromGroup(defs, 3);
    pickFromGroup(mids, 3);
    pickFromGroup(fwds, 2);

    // Nếu chưa đủ 9 người (thiếu vị trí nào đó), lấy tiếp các cầu thủ OVR cao nhất còn lại
    if (picked.length < 9) {
      const remaining = [...unassigned]
        .filter((p) => !pickedIds.has(p.id.toString()))
        .sort((a, b) => getPlayerOvr(b) - getPlayerOvr(a));

      for (const p of remaining) {
        if (picked.length >= 9) break;
        picked.push(p);
        pickedIds.add(p.id.toString());
      }
    }

    const newSubs: (Player | null)[] = Array(9).fill(null);
    picked.forEach((p, idx) => {
      if (idx < 9) newSubs[idx] = p;
    });

    setSubstitutes(newSubs);
    setIsModified(true);
    setSavedSuccess(t('tactics.auto_pick_bench_success', 'Đã tự động chọn 9 cầu thủ dự bị tối ưu nhất!'));
    setTimeout(() => setSavedSuccess(''), 3000);
  };

  // Apply Coach Preferred Formation
  const handleApplyCoachFormation = () => {
    const preset = headCoach?.preferredTactic;
    const formationId = preset?.formationId || headCoach?.preferredFormation?.id;
    if (formationId) {
      const coachRoles = preset?.positions?.length ? readPositionRoles(preset.positions.map((position: any) => ({
        formation_position_id: position.formationPositionId, role: position.role, duty: position.duty,
      }))) : undefined;
      handleFormationChange(String(formationId), coachRoles);
      if (preset) {
        setMentality(preset.mentality); setTempo(preset.tempo); setPassingStyle(preset.passingStyle);
        setPressing(preset.pressingIntensity); setDefensiveLine(preset.defensiveLine);
      } else if (headCoach.tacticalStyle) {
        setMentality(headCoach.tacticalStyle === 'TIKI_TAKA' ? 'ATTACKING' : 'BALANCED');
      }
      setIsModified(true);
    }
  };

  // Save / Update Tactic to Database

  // Chuyển đổi tuyến đội (Đội 1 <-> Đội trẻ U21)
  const handleSwitchSquadTab = async (targetSquad: 'FIRST_TEAM' | 'YOUTH_U21') => {
    if (targetSquad === activeSquadTab || !club?.id) return;
    setActiveSquadTab(targetSquad);
    setPositionRoles({});
    setDutyDirections({});
    setEditingSlotId(null);
    setLoading(true);
    setSwapTarget(null);
    try {
      const tacticRes: any = await tacticsApi.getClubTactics(club.id, targetSquad);
      if (tacticRes) {
        const formId = tacticRes.formation_id ? tacticRes.formation_id.toString() : '1';
        setSelectedFormationId(formId);
        if (tacticRes.mentality) setMentality(tacticRes.mentality);
        if (tacticRes.tempo !== undefined) setTempo(Number(tacticRes.tempo));
        if (tacticRes.pressing_intensity !== undefined) setPressing(Number(tacticRes.pressing_intensity));
        if (tacticRes.defensive_line !== undefined) setDefensiveLine(Number(tacticRes.defensive_line));
        if (tacticRes.passing_style) setPassingStyle(tacticRes.passing_style);
        if (tacticRes.headCoach) {
          setHeadCoach(tacticRes.headCoach);
        } else if (club?.id) {
          transfersApi.getClubStaff(club.id).then((staffList) => {
            if (Array.isArray(staffList) && staffList.length > 0) {
              const coach = targetSquad === 'YOUTH_U21'
                ? (staffList.find((s) => s.role === 'HEAD_COACH_YOUTH') || staffList.find((s) => s.role === 'ASSISTANT_COACH_YOUTH'))
                : (staffList.find((s) => s.role === 'HEAD_COACH') || staffList.find((s) => s.role === 'ASSISTANT_COACH'));
              setHeadCoach(coach || null);
            }
          }).catch(() => {});
        }

        setSavedTacticInfo({
          id: tacticRes.id?.toString(),
          name: tacticRes.name || (targetSquad === 'YOUTH_U21' ? t('tactics.youth_tactic_default_name', 'Đội hình trẻ U21') : t('tactics.default_tactic_name', 'Đội hình chính')),
          updatedAt: tacticRes.updated_at,
          formationId: formId,
        });

        const savedPositions = tacticRes.club_tactic_positions || [];
        setPositionRoles(readPositionRoles(savedPositions));
        const newLineup: Record<string, Player | null> = {};
        savedPositions.forEach((pos: any) => {
          if (pos.formation_position_id && pos.players) {
            const p = pos.players;
            const matchInClub = players.find((pl) => pl.id.toString() === p.id.toString());
            const sqType = matchInClub?.squad_type || p.squad_type || (targetSquad === 'YOUTH_U21' ? 'YOUTH_U21' : 'FIRST_TEAM');
            const isCorrectSquad = targetSquad === 'FIRST_TEAM'
              ? (!sqType || sqType === 'FIRST_TEAM')
              : (sqType === 'YOUTH_U21');
            if (!isCorrectSquad) return;
            const enriched = matchInClub || {
              id: p.id.toString(),
              name: p.name || `${p.first_name || ''} ${p.last_name || ''}`.trim(),
              first_name: p.first_name,
              last_name: p.last_name,
              squad_number: p.squad_number,
              photo_url: p.photo_url || '/assets/players/default.png',
              age: p.age || 20,
              preferred_foot: p.preferred_foot || 'RIGHT',
                status: p.status || p.player_status,
              position: p.position || pos.formation_positions?.slot_code || 'MID',
              player_positions: p.player_positions,
              overall_rating: p.overall_rating ?? p.ovr ?? 60,
              ovr: p.ovr ?? p.overall_rating ?? 60,
              squad_type: sqType,
            };
            newLineup[pos.formation_position_id.toString()] = enriched as Player;
          }
        });
        setLineupMap(newLineup);

        const loadedSubs: (Player | null)[] = Array(9).fill(null);
        if (tacticRes.substitutes && Array.isArray(tacticRes.substitutes)) {
          tacticRes.substitutes.forEach((sub: any, idx: number) => {
            const slotIdx = (sub.order_no && sub.order_no >= 1 && sub.order_no <= 9) ? sub.order_no - 1 : idx;
            if (slotIdx >= 0 && slotIdx < 9 && sub.players) {
              const p = sub.players;
              const enriched = players.find((pl) => pl.id.toString() === p.id.toString()) || {
                id: p.id.toString(),
                name: p.name || `${p.first_name || ''} ${p.last_name || ''}`.trim(),
                first_name: p.first_name,
                last_name: p.last_name,
                squad_number: p.squad_number,
                photo_url: p.photo_url || '/assets/players/default.png',
                age: p.age || 20,
                preferred_foot: p.preferred_foot || 'RIGHT',
                status: p.status || p.player_status,
                position: p.position || 'MID',
                player_positions: p.player_positions,
                overall_rating: p.overall_rating ?? p.ovr ?? 60,
                ovr: p.ovr ?? p.overall_rating ?? 60,
              };
              loadedSubs[slotIdx] = enriched as Player;
            }
          });
        }
        setSubstitutes(loadedSubs);
      }
      setIsModified(false);
    } catch (err) {
      console.error('Error switching squad tab:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const positionsPayload = (currentFormation?.formation_positions || []).map((pos) => {
        const player = lineupMap[pos.id.toString()];
        return {
          formationPositionId: pos.id.toString(),
          playerId: player ? player.id.toString() : null,
          ...(positionRoles[pos.id.toString()] || DEFAULT_POSITION_ROLE),
        };
      });

      const substitutesPayload = substitutes.map((player, idx) => ({
        playerId: player ? player.id.toString() : null,
        orderNo: idx + 1,
      }));

      const payload = {
        formationId: selectedFormationId,
        mentality,
        tempo,
        passingStyle,
        pressingIntensity: pressing,
        defensiveLine,
        positions: positionsPayload,
        substitutes: substitutesPayload,
      };

      let res: any;
      if (onSaveTactics) {
        res = await onSaveTactics(payload);
      } else if (club?.id) {
        res = await tacticsApi.updateClubTactics(club.id, payload, activeSquadTab);
      }

      setSavedTacticInfo({
        id: res?.tactic?.id?.toString() || savedTacticInfo?.id,
        name: res?.tactic?.name || t('tactics.default_tactic_name', 'Đội hình chính'),
        updatedAt: new Date().toISOString(),
        formationId: selectedFormationId,
      });

      setIsModified(false);
      setTacticsError('');
    } catch (err: any) {
      setTacticsError(err.response?.data?.message || t('tactics.save_failed', 'Không thể lưu chiến thuật'));
    } finally {
      setSaving(false);
    }
  };

  const getPosColorClass = (code?: string) => {
    if (!code) return 'pos-mid';
    const c = code.toUpperCase();
    if (c.includes('GK')) return 'pos-gk';
    if (c.includes('B') || c.includes('CB') || c.includes('LB') || c.includes('RB')) return 'pos-def';
    if (c.includes('M') || c.includes('DM') || c.includes('CM') || c.includes('AM')) return 'pos-mid';
    return 'pos-fwd';
  };

  // Đếm số lượng cầu thủ trên ghế dự bị
  const activeSubsCount = useMemo(() => {
    return substitutes.filter(Boolean).length;
  }, [substitutes]);

  const roleName = (role: string) => role === 'STANDARD' ? t('tactics_roles.standard') : t(`player_status.role_${role}`, role.replaceAll('_', ' '));
  const dutyName = (duty: string) => t(`tactics_roles.duty_${duty}`);
  const cyclePositionRole = (slotId: string) => {
    if (!rolesMode || loading || saving) return;
    const slot = startingSlots.find(position => String(position.id) === slotId);
    if (!slot) return;
    setPositionRoles(previous => ({ ...previous, [slotId]: { ...(previous[slotId] || DEFAULT_POSITION_ROLE), role: nextPlayerRole(slot, (previous[slotId] || DEFAULT_POSITION_ROLE).role) } }));
    setEditingSlotId(slotId);
    setIsModified(true);
  };
  const cyclePositionDuty = (slotId: string) => {
    if (loading || saving) return;
    const current = positionRoles[slotId] || DEFAULT_POSITION_ROLE;
    const next = nextPlayerDuty(current.duty, dutyDirections[slotId] || 1);
    setPositionRoles(previous => ({ ...previous, [slotId]: { ...(previous[slotId] || DEFAULT_POSITION_ROLE), duty: next.duty } }));
    setDutyDirections(previous => ({ ...previous, [slotId]: next.direction }));
    setEditingSlotId(slotId);
    setIsModified(true);
  };
  const outsideCount = squadPlayers.filter(player => !startingPlayerIds.has(String(player.id)) && !benchPlayerIds.has(String(player.id))).length;
  const { drag, dragEvents, shouldIgnoreClick } = useLineupDrag({
    enabled: !rolesMode && !loading && !saving,
    resetKey: `${club?.id}:${activeSquadTab}:${selectedFormationId}`,
    onDrop: applyLineupMove,
  });
  const inspectPlayer = (player: Player | null) => {
    if (player && !shouldIgnoreClick()) setInspectedPlayer(rosterById.get(String(player.id)) || player);
  };
  const getPlayerFitness = (player: Player | null): number | null => {
    if (!player) return null;
    const latest = rosterById.get(String(player.id));
    return (latest ? getSquadFitness(latest) : null) ?? getSquadFitness(player);
  };
  const formatFitnessMeta = (fitness: number | null) =>
    fitness == null ? '' : ` · ${t('tactics.fitness', 'Thể lực')}: ${Math.round(fitness)}%`;
  const formatSuitabilityMeta = (suitability: SlotSuitability | null) => {
    if (!suitability || suitability.level === 'natural') return '';
    const label = suitability.level === 'out'
      ? t('tactics.fit_out', 'Sai vị trí nặng')
      : t('tactics.fit_secondary', 'Trái vị trí nhẹ');
    const ovrPart = suitability.effectiveOvr !== suitability.baseOvr
      ? `OVR ${suitability.baseOvr} → ${suitability.effectiveOvr}`
      : `OVR ${suitability.effectiveOvr}`;
    return ` · ${label} (${ovrPart})`;
  };
  const keyboardSelect = (event: React.KeyboardEvent<HTMLElement>, select: () => void) => {
    if (event.target !== event.currentTarget || !['Enter', ' '].includes(event.key)) return;
    event.preventDefault(); event.stopPropagation(); select();
  };

  return (
    <div className="tactics-main-layout tactics-landscape" aria-busy={loading} onKeyDown={event => { if (event.key === 'Escape') setSwapTarget(null); }}>
      {/* CỘT TRÁI: PANEL HLV + SA BÀN CHIẾN THUẬT */}
      <div className="tactics-left-col">
        {/* SQUAD SELECTION HEADER BAR */}
        <div className="glass-panel" style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 20px',
          borderRadius: '12px',
          border: '1.5px solid rgba(255, 255, 255, 0.1)',
          background: 'linear-gradient(135deg, var(--game-input), var(--game-raised))',
          flexWrap: 'wrap',
          gap: '12px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--game-dim)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {t('tactics.squad_level', 'Tuyến Đội:')}
            </span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className={`btn btn-sm ${activeSquadTab === 'FIRST_TEAM' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => handleSwitchSquadTab('FIRST_TEAM')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontWeight: 700,
                  padding: '7px 16px',
                  borderRadius: '8px',
                  ...(activeSquadTab === 'FIRST_TEAM' ? {
                    background: 'var(--game-green-strong)',
                    borderColor: 'var(--game-success)',
                    color: 'var(--game-on-color)',
                    boxShadow: '0 4px 12px rgba(16, 185, 129, 0.35)',
                  } : { background: 'rgba(255, 255, 255, 0.06)', color: 'var(--game-dim)' })
                }}
              >
                <Shield size={15} /> {t('tactics.first_team', 'Đội Một')} ({firstTeamCount}/{squadLimits.firstTeamLimit})
              </button>

              <button
                type="button"
                className={`btn btn-sm ${activeSquadTab === 'YOUTH_U21' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => handleSwitchSquadTab('YOUTH_U21')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontWeight: 700,
                  padding: '7px 16px',
                  borderRadius: '8px',
                  ...(activeSquadTab === 'YOUTH_U21' ? {
                    background: 'var(--game-green-strong)', borderColor: 'var(--game-success)', color: 'var(--game-on-color)', boxShadow: '0 4px 12px rgba(16, 185, 129, 0.35)',
                  } : { background: 'rgba(255, 255, 255, 0.06)', color: 'var(--game-dim)' })
                }}
              >
                <Sparkles size={15} /> {t('tactics.youth_u21', 'Đội Trẻ U21')} ({youthTeamCount}/{squadLimits.youthLimit})
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem' }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 10px',
              borderRadius: '6px',
              background: 'rgba(16, 185, 129, 0.15)', color: 'var(--game-success)',
              fontWeight: 600,
            }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'currentColor' }}></span>
              {activeSquadTab === 'FIRST_TEAM' ? t('tactics.viewing_first_team', 'Sơ đồ & Đội hình Đội 1') : t('tactics.viewing_youth_u21', 'Sơ đồ & Đội hình Đội Trẻ U21')}
            </span>
          </div>
        </div>

        {activeTabOverLimitMessage && (
          <div
            role="alert"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '10px 16px',
              borderRadius: '10px',
              background: 'var(--game-gold-soft)',
              border: '1px solid var(--game-gold-line)',
              color: 'var(--game-gold)',
              fontSize: '0.86rem',
              fontWeight: 600,
            }}
          >
            <AlertCircle size={17} style={{ flexShrink: 0 }} />
            <span>{activeTabOverLimitMessage}</span>
          </div>
        )}

        {/* PANEL HUẤN LUYỆN VIÊN TRƯỞNG */}
        <div className="tactics-coach-panel glass-panel">
          <div className="coach-panel-avatar-wrap">
            <StaffAvatar
              name={headCoach?.name || t('tactics.head_coach_default', 'Huấn luyện viên trưởng')}
              role={headCoach?.role || (activeSquadTab === 'YOUTH_U21' ? 'HEAD_COACH_YOUTH' : 'HEAD_COACH')}
              photoUrl={headCoach?.photoUrl || headCoach?.photo_url}
              size={58}
            />
            <div className="coach-nation-badge" title={headCoach?.nationality || 'Vietnam'}>
              {headCoach?.countryFlag ? (
                <img src={headCoach.countryFlag} alt="" style={{ width: 14, height: 10, borderRadius: 2, marginRight: 3, objectFit: 'cover', display: 'inline-block', verticalAlign: 'middle' }} />
              ) : null}
              <span>{headCoach?.countryCode || 'VIE'}</span>
            </div>
          </div>

          <div className="coach-panel-info">
            <div className="coach-title-row">
              <span className="badge-coach-role">{headCoach?.role === 'ASSISTANT_COACH'
                ? t('staff.assistant_coach', 'Trợ lý HLV')
                : headCoach?.role === 'ASSISTANT_COACH_YOUTH'
                  ? t('staff.assistant_coach_youth', 'Trợ lý HLV đội trẻ U21')
                  : headCoach?.role === 'HEAD_COACH_YOUTH'
                    ? t('staff.head_coach_youth', 'HLV trưởng đội trẻ U21')
                    : t('staff.head_coach', 'HLV trưởng')}</span>
              <span className="badge-coach-license">
                <Award size={13} /> {t('tactics.license')} {headCoach?.coachingLicense || 'PRO'}
              </span>
            </div>
            <h3 className="coach-name">{headCoach?.name || t('tactics.head_coach_default', 'Huấn luyện viên trưởng')}</h3>
            <div className="coach-meta-row">
              <span className="coach-style">
                <Flame size={13} /> {t('tactics.philosophy')}: <strong>{headCoach?.tacticalStyle
                  ? t(`staff.style_${headCoach.tacticalStyle.toLowerCase()}`, headCoach.tacticalStyle)
                  : t('staff.style_balanced')}</strong>
              </span>
              <span className="coach-rep">
                ⭐ {t('tactics.reputation')}: <strong>{(headCoach?.reputation || 6000).toLocaleString()}</strong>
              </span>
            </div>
          </div>

          <div className="coach-panel-action">
            <div className="coach-pref-box">
              <small>{t('tactics.favorite_formation')}</small>
              <strong>{headCoach?.preferredFormation?.name || t('tactics.default_formation_name')}</strong>
            </div>
            <button
              type="button"
              className="btn-apply-coach-tactic"
              onClick={handleApplyCoachFormation}
              title={t('tactics.apply_coach_tooltip', 'Áp dụng ngay sơ đồ và triết lý bóng đá của HLV trưởng')}
            >
              <Zap size={14} /> {t('tactics.apply_coach_formation')}
            </button>
          </div>
        </div>

        {/* SA BÀN CHIẾN THUẬT */}
        <section className="tactics-pitch-section glass-panel">
          {/* Status Bar Đồng bộ CSDL */}
          <div className="tactics-db-status-bar">
            <div className="status-bar-left">
              <div className="db-badge-wrap">
                {isModified ? (
                  <span className="badge-sync warning">
                    <AlertCircle size={13} /> {t('tactics.unsaved_changes')}
                  </span>
                ) : (
                  <span className="badge-sync synced">
                    <CheckCircle2 size={13} /> {t('tactics.saved_synced')}
                  </span>
                )}
              </div>
              <span className="db-info-text">
                {t('tactics.tactic_label', 'Chiến thuật:')} <strong>{savedTacticInfo?.name || t('tactics.default_tactic_name', 'Đội hình chính')}</strong> 
              </span>
            </div>

            <div className="status-bar-right">
              <span className="tactic-current-tag">
                {t('tactics.formation_label', 'Sơ đồ:')} <strong>{currentFormation?.name}</strong> ({currentFormation?.code})
              </span>
              <button type="button" className="tactics-team-instructions" onClick={() => setShowTacticsModal(true)}>
                <Sliders size={15} />{t('tactics.instructions')}
              </button>
            </div>
          </div>

          {savedSuccess && (
            <div className="tactics-alert-success">
              <CheckCircle2 size={18} />
              <span>{savedSuccess}</span>
            </div>
          )}

          {tacticsError && (
            <div
              role="alert"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                padding: '10px 14px',
                borderRadius: '10px',
                background: 'var(--game-danger-soft)',
                border: '1px solid var(--game-danger)',
                color: 'var(--game-danger)',
                fontSize: '0.86rem',
                fontWeight: 700,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertCircle size={17} style={{ flexShrink: 0 }} />
                <span>{tacticsError}</span>
              </div>
              <button
                type="button"
                onClick={() => setTacticsError('')}
                aria-label={t('common.close', 'Đóng')}
                style={{ background: 'transparent', border: 0, color: 'inherit', cursor: 'pointer', display: 'inline-flex', padding: '2px' }}
              >
                <X size={15} />
              </button>
            </div>
          )}

          {!rolesMode && <div className="tactics-drag-hint" aria-live="polite">
            <span>{swapTarget ? t('tactics_drag.keyboard_selected', { name: swapTarget.player?.name || '' }) : t('tactics_drag.hint')}</span>
            {swapTarget && <button type="button" onClick={() => setSwapTarget(null)}>{t('tactics_drag.cancel')}</button>}
          </div>}
          {rolesMode && <div className="tactics-role-mode-hint"><PlayStyleIcon size={19} /><span>{t('tactics_roles.pitch_help')}</span></div>}
          <div className="tactics-board-stage">
          <div className="tactics-pitch-wrapper">
            <div className="pitch-container">
              <svg className="tactics-field-lines" viewBox="0 0 1000 640" preserveAspectRatio="none" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <rect x="20" y="20" width="960" height="600" rx="2" />
                <path d="M500 20v600M20 190h150v260H20m960-260H830v260h150M20 260h55v120H20m960-120h-55v120h55" />
                <circle cx="500" cy="320" r="78" /><circle cx="500" cy="320" r="3" fill="currentColor" />
                <path d="M170 260a75 75 0 0 1 0 120m660-120a75 75 0 0 0 0 120" />
              </svg>
              <div className="pitch-direction-hint">{t('tactics_roles.attack_direction')} →</div>

              {/* Player Tokens on Pitch */}
              {currentFormation?.formation_positions?.map((pos: FormationPosition) => {
                const assignedPlayer = lineupMap[pos.id.toString()] || null;
                const resolvedPlayer = assignedPlayer ? (rosterById.get(String(assignedPlayer.id)) || assignedPlayer) : null;
                const { left: xPercent, top: yPercent } = landscapeCoordinates(pos);
                const setting = positionRoles[String(pos.id)] || DEFAULT_POSITION_ROLE;
                const targetKey = `starter:${pos.id}`;
                const isGK = pos.slot_code?.includes('GK');
                const isSelected = swapTarget?.type === 'STARTER' && swapTarget.slotId === pos.id.toString();
                const posColor = getPosColorClass(pos.slot_code);
                const fitness = getPlayerFitness(assignedPlayer);
                const fitnessMeta = formatFitnessMeta(fitness);
                const suitability = resolvedPlayer ? evaluateSlotSuitability(resolvedPlayer, pos) : null;
                const suitabilityMeta = formatSuitabilityMeta(suitability);
                const fitClass = suitability ? `pos-fit-${suitability.level}` : '';

                const displayName = assignedPlayer ? tacticalPlayerName(assignedPlayer) : pos.slot_code;

                return (
                  <div
                    key={pos.id}
                    className={`player-token ${fitClass} ${isSelected ? 'selected-for-swap' : ''} ${rolesMode ? 'role-mode-token' : ''} ${rolesMode && editingSlotId === String(pos.id) ? 'editing-role' : ''} ${drag?.over === targetKey ? 'lineup-drop-target' : ''}`}
                    data-lineup-target={targetKey}
                    data-dragging={drag?.source === targetKey || undefined}
                    {...(assignedPlayer ? dragEvents({ type: 'STARTER', slotId: String(pos.id) }, assignedPlayer.name || displayName) : {})}
                    style={{ left: `${xPercent}%`, top: `${yPercent}%` }}
                    onClick={() => { if (!shouldIgnoreClick()) { if (rolesMode) handleStarterClick(String(pos.id)); else inspectPlayer(assignedPlayer); } }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={event => keyboardSelect(event, () => handleStarterClick(String(pos.id)))}
                    aria-describedby={!rolesMode ? 'tactics-keyboard-help' : undefined}
                    aria-label={`${pos.slot_code} · ${assignedPlayer?.name || t('tactics.empty_slot')} · ${roleName(setting.role)} · ${dutyName(setting.duty)}${suitabilityMeta}${fitnessMeta}`}
                    title={`${assignedPlayer?.name || pos.slot_code} · ${roleName(setting.role)} · ${dutyName(setting.duty)}${suitabilityMeta}${fitnessMeta}`}
                  >
                    <div className="token-avatar-wrap" data-drag-handle>
                      <div className={`token-circle ${posColor} ${isGK ? 'gk' : ''}`}>
                        {rolesMode ? <button type="button" className="token-role-switch" aria-label={t('tactics_roles.change_role', { role: roleName(setting.role) })} title={t('tactics_roles.change_role', { role: roleName(setting.role) })}
                          onClick={event => { event.stopPropagation(); cyclePositionRole(String(pos.id)); }}><PlayStyleIcon role={setting.role} size={30} /></button> : assignedPlayer?.photo_url ? (
                          <img
                            src={getFacepackUrl(assignedPlayer.photo_url)}
                            alt=""
                            className="token-face-img"
                            draggable={false}
                            onError={(e) => {
                              (e.currentTarget as HTMLElement).style.display = 'none';
                            }}
                          />
                        ) : (
                          <span className="token-empty-initial">
                            {assignedPlayer?.squad_number || pos.slot_code}
                          </span>
                        )}
                      </div>
                      {assignedPlayer && <PlayerFitnessRing fitness={fitness} />}

                      {assignedPlayer?.squad_number && (
                        <span className="token-number-badge" title={t('tactics.shirt_tooltip', 'Số áo: {num}').replace('{num}', String(assignedPlayer.squad_number))}>
                          {assignedPlayer.squad_number}
                        </span>
                      )}

                      {assignedPlayer && (
                        <span
                          className={`token-ovr-badge ovr-fit-${suitability?.level || 'natural'}`}
                          title={
                            suitability && suitability.level !== 'natural'
                              ? `OVR: ${suitability.baseOvr} → ${suitability.effectiveOvr} (${suitability.level === 'out' ? t('tactics.fit_out', 'Sai vị trí nặng') : t('tactics.fit_secondary', 'Trái vị trí nhẹ')})`
                              : t('skill_modal.ovr_range_label')
                          }
                        >
                          {suitability ? suitability.effectiveOvr : getPlayerOvr(assignedPlayer)}
                        </span>
                      )}
                      {assignedPlayer && <PlayerAvailabilityBadges player={assignedPlayer.status?.next_match !== undefined ? assignedPlayer : rosterById.get(String(assignedPlayer.id)) || assignedPlayer} compact onInspect={() => setInspectedPlayer(rosterById.get(String(assignedPlayer.id)) || assignedPlayer)} />}
                      {rolesMode ? <button type="button" className={`token-duty-switch duty-${setting.duty}`} aria-label={t('tactics_roles.change_duty', { duty: dutyName(setting.duty) })} title={t('tactics_roles.change_duty', { duty: dutyName(setting.duty) })}
                        onClick={event => { event.stopPropagation(); cyclePositionDuty(String(pos.id)); }}>{setting.duty === 'ATTACK' ? <ArrowUp size={17} strokeWidth={3} /> : setting.duty === 'DEFEND' ? <ArrowDown size={17} strokeWidth={3} /> : <Minus size={17} strokeWidth={3} />}</button>
                        : setting.duty !== 'SUPPORT' && <span className={`token-duty-arrow duty-${setting.duty}`} aria-label={dutyName(setting.duty)}>{setting.duty === 'ATTACK' ? <ArrowUp size={19} strokeWidth={3} /> : <ArrowDown size={19} strokeWidth={3} />}</span>}
                    </div>

                    <div className="token-info-pill">
                      <span className={`token-pos-tag ${posColor}`}>{pos.slot_code}</span>
                      <button type="button" className="token-player-name player-profile-link" title={assignedPlayer?.name || pos.slot_code}
                        onClick={event => { event.stopPropagation(); if (!shouldIgnoreClick()) { if (rolesMode) handleStarterClick(String(pos.id)); else inspectPlayer(assignedPlayer); } }}>
                        {displayName}
                      </button>
                    </div>
                    {rolesMode && <button type="button" className="token-role-label" title={t('tactics_roles.change_role', { role: roleName(setting.role) })} onClick={event => { event.stopPropagation(); cyclePositionRole(String(pos.id)); }}>{roleName(setting.role)}</button>}

                  </div>
                );
              })}
            </div>
          </div>

          <section className="bench-section tactics-bench-strip" aria-label={t('tactics.tab_bench')}>
            <div className="tactics-roster-toolbar"><h3><UserX size={12} />{t('tactics.tab_bench')} <span>{activeSubsCount}/9</span></h3></div>
            <div className="bench-grid-list">
              {substitutes.map((subPlayer, idx) => {
                const targetKey = 'bench:' + idx;
                const isSelected = swapTarget?.type === 'BENCH' && swapTarget.index === idx;
                const resolvedSub = subPlayer ? (rosterById.get(String(subPlayer.id)) || subPlayer) : null;
                const fitness = getPlayerFitness(subPlayer);
                const fitnessMeta = formatFitnessMeta(fitness);
                return <div key={idx}
                  className={'bench-slot-row roster-token ' + (isSelected ? 'active-selected ' : '') + (drag?.over === targetKey ? 'lineup-drop-target ' : '') + (!subPlayer ? 'empty-slot-card' : '')}
                  data-lineup-target={targetKey} data-dragging={drag?.source === targetKey || undefined}
                  {...(subPlayer ? dragEvents({ type: 'BENCH', index: idx }, subPlayer.name || '') : {})}
                  role="button" tabIndex={0} aria-label={t('tactics_drag.bench_slot', { number: idx + 1 }) + ' · ' + (subPlayer?.name || t('tactics_drag.empty')) + fitnessMeta}
                  title={subPlayer ? `${subPlayer.name}${fitnessMeta}` : undefined}
                  aria-describedby="tactics-keyboard-help" onKeyDown={event => keyboardSelect(event, () => handleBenchClick(idx))}
                  onClick={() => inspectPlayer(subPlayer)}>
                  <span className="bench-slot-num-badge">{idx + 1}</span>
                  {subPlayer ? <>
                    <button type="button" className="btn-remove-sub" onClick={event => handleRemoveFromBench(event, idx)} aria-label={t('tactics.remove_from_bench')} title={t('tactics.remove_from_bench')}><X size={11} /></button>
                    <div className="bench-drag-avatar" data-drag-handle>
                      <PlayerAvatar name={subPlayer.name} position={getPlayerPos(resolvedSub)} photoUrl={subPlayer.photo_url} />
                      <PlayerFitnessRing fitness={fitness} />
                      <span className="roster-ovr-badge">{getPlayerOvr(resolvedSub)}</span>
                      <PlayerAvailabilityBadges player={subPlayer.status?.next_match !== undefined ? subPlayer : resolvedSub || subPlayer} compact onInspect={() => inspectPlayer(subPlayer)} />
                    </div>
                    <div className="roster-name-pill"><span className={'slot-code-badge ' + getPosColorClass(getPlayerPos(subPlayer))}>{getPlayerPos(subPlayer) || 'SUB'}</span>
                      <button type="button" className="bench-player-name player-profile-link" title={subPlayer.name} onClick={event => { event.stopPropagation(); inspectPlayer(subPlayer); }}>{tacticalPlayerName(subPlayer)}</button>
                    </div>
                  </> : <span className="bench-empty-content" title={t('tactics_drag.empty')}><Plus size={20} /></span>}
                </div>;
              })}
            </div>
          </section>
          <aside className={'tactics-reserve-rail ' + (drag?.over === 'reserves' ? 'lineup-drop-target' : '')} aria-label={t('tactics.tab_reserves')} data-lineup-target="reserves">
            <h3><Users size={12} /><span>{t('tactics_roles.outside_short')}</span><small>{outsideCount}</small></h3>
            <div className="bench-player-list">
              {reservePlayers.length === 0 ? <div className="reserve-rail-empty"><Info size={15} /><span>{t('tactics_drag.empty')}</span></div> : reservePlayers.map(player => {
                const targetKey = 'reserve:' + player.id;
                const isSelected = swapTarget?.type === 'RESERVE' && String(swapTarget.player.id) === String(player.id);
                const fitness = getPlayerFitness(player);
                const fitnessMeta = formatFitnessMeta(fitness);
                return <div key={player.id} className={'bench-player-row reserve-token roster-token ' + (isSelected ? 'active-selected ' : '') + (drag?.over === targetKey ? 'lineup-drop-target' : '')}
                  data-lineup-target={targetKey} data-dragging={drag?.source === targetKey || undefined}
                  {...dragEvents({ type: 'RESERVE', playerId: String(player.id) }, player.name || '')}
                  role="button" tabIndex={0} aria-label={`${player.name}${fitnessMeta}`} title={`${player.name}${fitnessMeta}`} aria-describedby="tactics-keyboard-help"
                  onKeyDown={event => keyboardSelect(event, () => handleReserveClick(player))} onClick={() => inspectPlayer(player)}>
                  <div className="bench-drag-avatar" data-drag-handle><PlayerAvatar name={player.name} position={getPlayerPos(player)} photoUrl={player.photo_url} />
                    <PlayerFitnessRing fitness={fitness} />
                    <span className="roster-ovr-badge">{getPlayerOvr(player)}</span>
                    <PlayerAvailabilityBadges player={rosterById.get(String(player.id)) || player} compact onInspect={() => inspectPlayer(player)} />
                  </div>
                  <div className="roster-name-pill"><span className={'slot-code-badge ' + getPosColorClass(getPlayerPos(player))}>{getPlayerPos(player) || 'RES'}</span>
                    <button type="button" className="bench-player-name player-profile-link" title={player.name} onClick={event => { event.stopPropagation(); inspectPlayer(player); }}>{tacticalPlayerName(player)}</button>
                  </div>
                  <button type="button" className="btn-add-to-sub" onClick={event => handleQuickAddToBench(event, player)} aria-label={t('tactics.add_to_bench')} title={t('tactics.add_to_bench')}><Plus size={11} /></button>
                </div>;
              })}
            </div>
            <div className="tactics-outside-drop" data-lineup-target="reserves" title={t('tactics_drag.outside_drop')}>
              {swapTarget && swapTarget.type !== 'RESERVE' ? <button type="button" onClick={() => applyLineupMove(keyboardLocation(swapTarget), { type: 'RESERVES' })}>{t('tactics_drag.move_outside')}</button> : <span>{t('tactics_roles.outside_drop_short')}</span>}
            </div>
          </aside>
          {/* ACTION BUTTONS DƯỚI SA BÀN */}
          <div className="tactics-actions-bar">
            <button type="button" className={`btn-tactic-action btn-secondary ${rolesMode ? 'roles-active' : ''}`} aria-pressed={rolesMode}
              onClick={() => { setRolesMode(!rolesMode); setSwapTarget(null); setEditingSlotId(null); }}>
              <PlayStyleIcon size={26} /><span>{t('tactics_roles.mode')}</span>
            </button>
            <button
              type="button"
              className="btn-tactic-action btn-secondary"
              onClick={() => setShowFormationModal(true)}
              aria-label={`${t('tactics_roles.formation')}: ${currentFormation?.code || ''}`}
            >
              <Compass size={16} />
              <span>{currentFormation?.code || t('tactics_roles.formation')}</span>
            </button>

            <button
              type="button"
              className={`btn-tactic-action btn-primary ${isModified ? 'pulse-btn' : ''}`}
              onClick={handleSave}
              disabled={saving || loading}
            >
              {saving ? <Loader2 className="spinner-icon" size={16} /> : <Save size={16} />}
              <span>{saving ? t('tactics.saving') : t('tactics_roles.save')}</span>
            </button>
            <button type="button" className="btn-tactic-action btn-secondary" onClick={handleAutoPickBench} disabled={loading}>
              <Sparkles size={23} /><span>{t('tactics_roles.auto_bench')}</span>
            </button>
          </div>
          </div>

        </section>
      </div>

      <span id="tactics-keyboard-help" className="tactics-keyboard-help">{t('tactics_drag.keyboard_help')}</span>
      {drag && <div className="tactics-drag-ghost" style={{ left: drag.x + 14, top: drag.y + 14 }} aria-hidden="true"><Users size={16} />{drag.label}</div>}

      {/* MODAL 1: CHỌN SƠ ĐỒ ĐỘI HÌNH */}
      {showFormationModal && (
        <div className="tactics-modal-overlay" onClick={() => setShowFormationModal(false)}>
          <div className="tactics-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="tactics-modal-header">
              <div>
                <h3>{t('tactics.modal_formation_title')}</h3>
                <p>{t('tactics.formation_modal_desc', 'Khám phá và áp dụng các sơ đồ chiến thuật kinh điển')}</p>
              </div>
              <button className="btn-close-modal" onClick={() => setShowFormationModal(false)}>
                <X size={18} />
              </button>
            </div>

            {headCoach?.preferredFormation && (
              <div className="coach-pref-card">
                <div className="coach-pref-text">
                  <Trophy size={18} color="var(--game-gold)" />
                  <div>
                    <strong>{t('tactics.coach_fav_formation', 'Sơ đồ ưa thích của HLV {name}').replace('{name}', headCoach.name)}</strong>
                    <span>{headCoach.preferredFormation.name} ({headCoach.preferredFormation.code})</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={handleApplyCoachFormation}
                >
                  {t('tactics.apply_now', 'Áp Dụng Ngay')}
                </button>
              </div>
            )}

            <div className="formations-grid">
              {formations.map((f) => {
                const isActive = selectedFormationId.toString() === f.id.toString();
                return (
                  <div
                    key={f.id}
                    className={`formation-select-card ${isActive ? 'active' : ''}`}
                    onClick={() => handleFormationChange(f.id.toString())}
                  >
                    <div className="formation-card-head">
                      <span className="formation-code">{f.code}</span>
                      {isActive && <span className="badge-active-pill">{t('tactics.selected_badge', 'ĐANG CHỌN')}</span>}
                    </div>
                    <strong className="formation-name">{f.name}</strong>
                    <p className="formation-desc">{t('tactics.formation_desc_modern', 'Sơ đồ chiến thuật hiện đại với tính cơ động cao.')}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: CHỈ ĐẠO LỐI CHƠI & CHIẾN THUẬT */}
      {showTacticsModal && (
        <div className="tactics-modal-overlay" onClick={() => setShowTacticsModal(false)}>
          <div className="tactics-modal-content tactics-modal-sliders" onClick={(e) => e.stopPropagation()}>
            <div className="tactics-modal-header">
              <div>
                <h3>{t('tactics.modal_instructions_title')}</h3>
                <p>{t('tactics.instructions_modal_desc', 'Thiết lập phong cách thi đấu tổng thể của toàn đội')}</p>
              </div>
              <button className="btn-close-modal" onClick={() => setShowTacticsModal(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="tactics-sliders-body">
              <div className="slider-group">
                <label>{t('tactics.mentality_label', 'TƯ DUY CHIẾN THUẬT (MENTALITY)')}</label>
                <div className="mentality-buttons-row">
                  {[
                    { key: 'DEFENSIVE', label: t('tactics.mentality_defensive', 'Phòng Ngự'), color: 'blue' },
                    { key: 'BALANCED', label: t('tactics.mentality_balanced', 'Cân Bằng'), color: 'green' },
                    { key: 'ATTACKING', label: t('tactics.mentality_attacking', 'Tấn Công'), color: 'red' },
                  ].map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      className={`btn-mentality ${mentality === item.key ? 'active ' + item.color : ''}`}
                      onClick={() => { setMentality(item.key); setIsModified(true); }}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="slider-group">
                <div className="slider-label-row">
                  <span>{t('tactics.tempo_label', 'NHỊP ĐỘ TRẬN ĐẤU (TEMPO)')}</span>
                  <strong>{tempo} / 100</strong>
                </div>
                <input
                  type="range"
                  min="1"
                  max="100"
                  value={tempo}
                  onChange={(e) => { setTempo(Number(e.target.value)); setIsModified(true); }}
                  className="range-slider blue"
                />
                <div className="slider-hints">
                  <span>{t('tactics.tempo_slow', 'Chậm rãi, kiểm soát')}</span>
                  <span>{t('tactics.tempo_fast', 'Dồn dập, tốc độ cao')}</span>
                </div>
              </div>

              <div className="slider-group">
                <div className="slider-label-row">
                  <span>{t('tactics.pressing_label', 'CƯỜNG ĐỘ ÁP SÁT (PRESSING INTENSITY)')}</span>
                  <strong>{pressing} / 100</strong>
                </div>
                <input
                  type="range"
                  min="1"
                  max="100"
                  value={pressing}
                  onChange={(e) => { setPressing(Number(e.target.value)); setIsModified(true); }}
                  className="range-slider amber"
                />
                <div className="slider-hints">
                  <span>{t('tactics.pressing_low', 'Lùi sâu phòng ngự')}</span>
                  <span>{t('tactics.pressing_high', 'Pressing tầm cao')}</span>
                </div>
              </div>

              <div className="slider-group">
                <div className="slider-label-row">
                  <span>{t('tactics.defline_label', 'ĐỘ CAO HÀNG THỦ (DEFENSIVE LINE)')}</span>
                  <strong>{defensiveLine} / 100</strong>
                </div>
                <input
                  type="range"
                  min="1"
                  max="100"
                  value={defensiveLine}
                  onChange={(e) => { setDefensiveLine(Number(e.target.value)); setIsModified(true); }}
                  className="range-slider green"
                />
                <div className="slider-hints">
                  <span>{t('tactics.defline_low', 'Bẫy việt vị thấp')}</span>
                  <span>{t('tactics.defline_high', 'Dâng cao giữa sân')}</span>
                </div>
              </div>

              <div className="slider-group">
                <label>{t('tactics.passing_style_label', 'PHONG CÁCH CHUYỀN BÓNG')}</label>
                <div className="mentality-buttons-row">
                  {[
                    { key: 'SHORT', label: t('tactics.pass_short', 'Chuyền Ngắn (Tiki-Taka)') },
                    { key: 'MIXED', label: t('tactics.pass_mixed', 'Hỗn Hợp Linh Hoạt') },
                    { key: 'DIRECT', label: t('tactics.pass_direct', 'Trực Diện / Phản Công') },
                  ].map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      className={`btn-mentality ${passingStyle === item.key ? 'active green' : ''}`}
                      onClick={() => { setPassingStyle(item.key); setIsModified(true); }}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="tactics-modal-footer">
              <button
                type="button"
                className="btn btn-primary btn-block"
                onClick={() => setShowTacticsModal(false)}
              >
                {t('tactics.confirm_instructions')}
              </button>
            </div>
          </div>
        </div>
      )}
      {inspectedPlayer && <PlayerDetailModal player={inspectedPlayer} playersList={players} currentClubId={club?.id}
        onClose={() => setInspectedPlayer(null)} onSelectPlayer={setInspectedPlayer} />}
    </div>
  );
};
