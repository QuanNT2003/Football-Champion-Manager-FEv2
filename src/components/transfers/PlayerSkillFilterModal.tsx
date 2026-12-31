import { useTranslation } from '../../i18n';
import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  X,
  SlidersHorizontal,
  RotateCcw,
  Check,
  Search,
  Zap,
  Trash2,
  Globe,
  UserCheck,
  Sparkles,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { FilterOptionsResponse } from '../../services/transfers.service';

export interface SkillFilterValues {
  status?: 'ALL' | 'FREE' | 'LOAN' | 'TRANSFER';
  position?: string;
  minAge?: number;
  maxAge?: number;
  minPrice?: number;
  maxPrice?: number;
  nationalityId?: string;
  minOvr?: number;
  maxOvr?: number;
  attributes: Record<string, number>; // { [attrId]: minValue }
}

interface PlayerSkillFilterModalProps {
  hideStatus?: boolean;
  styleOptions?: { id: number; name: string; name_vi: string }[];
  currentStyleId?: string;
  onStyleApply?: (styleId: string) => void;
  isOpen: boolean;
  onClose: () => void;
  filterOptions: FilterOptionsResponse | null;
  currentValues: SkillFilterValues;
  onApply: (values: SkillFilterValues) => void;
  onReset: () => void;
}

const ATTRIBUTE_EN_NAMES: Record<string, string> = {
  // PHYSICAL
  PAC: 'Pace',
  ACC: 'Acceleration',
  STA: 'Stamina',
  STR: 'Strength',
  AGI: 'Agility',
  BAL: 'Balance',
  JUM: 'Jumping Reach',
  NAT: 'Natural Fitness',
  PWR: 'Shot Power',
  RES: 'Durability',
  // TECHNICAL
  FIN: 'Finishing',
  DRI: 'Dribbling',
  PAS: 'Passing',
  TEC: 'Technique',
  FIR: 'First Touch',
  HEA: 'Heading',
  TAC: 'Tackling',
  MAR: 'Marking',
  CRO: 'Crossing',
  LSH: 'Long Shots',
  // MENTAL
  DEC: 'Decisions',
  VIS: 'Vision',
  CMP: 'Composure',
  COM: 'Composure',
  POS: 'Positioning',
  ANT: 'Anticipation',
  BRA: 'Bravery',
  DET: 'Determination',
  FLA: 'Flair',
  LEA: 'Leadership',
  TEA: 'Teamwork',
  WOR: 'Work Rate',
  CON: 'Concentration',
  OTB: 'Off The Ball',
  // GOALKEEPING
  REF: 'Reflexes',
  GK_REF: 'Reflexes',
  GK_HAN: 'Handling',
  GK_AER: 'Aerial Reach',
  GK_OOO: 'One on Ones',
  GK_KIC: 'Kicking',
  HAN: 'Handling',
  ONE: 'One on Ones',
  OOO: 'One on Ones',
  AER: 'Aerial Reach',
  CMD: 'Command of Area',
  KIC: 'Kicking',
  THR: 'Throwing',
  PUN: 'Punching',
  RUS: 'Rushing Out',
};

const DEFAULT_ATTRIBUTES = [
  { id: '1', code: 'PAC', name: 'Pace', category: 'PHYSICAL' },
  { id: '2', code: 'ACC', name: 'Acceleration', category: 'PHYSICAL' },
  { id: '3', code: 'STA', name: 'Stamina', category: 'PHYSICAL' },
  { id: '4', code: 'STR', name: 'Strength', category: 'PHYSICAL' },
  { id: '5', code: 'AGI', name: 'Agility', category: 'PHYSICAL' },
  { id: '6', code: 'BAL', name: 'Balance', category: 'PHYSICAL' },
  { id: '7', code: 'JUM', name: 'Jumping Reach', category: 'PHYSICAL' },
  { id: '8', code: 'NAT', name: 'Natural Fitness', category: 'PHYSICAL' },
  { id: '9', code: 'PWR', name: 'Shot Power', category: 'PHYSICAL' },
  { id: '10', code: 'RES', name: 'Durability', category: 'PHYSICAL' },
  { id: '11', code: 'FIN', name: 'Finishing', category: 'TECHNICAL' },
  { id: '12', code: 'DRI', name: 'Dribbling', category: 'TECHNICAL' },
  { id: '13', code: 'PAS', name: 'Passing', category: 'TECHNICAL' },
  { id: '14', code: 'TEC', name: 'Technique', category: 'TECHNICAL' },
  { id: '15', code: 'FIR', name: 'First Touch', category: 'TECHNICAL' },
  { id: '16', code: 'HEA', name: 'Heading', category: 'TECHNICAL' },
  { id: '17', code: 'TAC', name: 'Tackling', category: 'TECHNICAL' },
  { id: '18', code: 'MAR', name: 'Marking', category: 'TECHNICAL' },
  { id: '19', code: 'CRO', name: 'Crossing', category: 'TECHNICAL' },
  { id: '20', code: 'LSH', name: 'Long Shots', category: 'TECHNICAL' },
  { id: '21', code: 'DEC', name: 'Decisions', category: 'MENTAL' },
  { id: '22', code: 'VIS', name: 'Vision', category: 'MENTAL' },
  { id: '23', code: 'CMP', name: 'Composure', category: 'MENTAL' },
  { id: '24', code: 'ANT', name: 'Anticipation', category: 'MENTAL' },
  { id: '25', code: 'OTB', name: 'Off The Ball', category: 'MENTAL' },
  { id: '26', code: 'POS', name: 'Positioning', category: 'MENTAL' },
  { id: '27', code: 'WOR', name: 'Work Rate', category: 'MENTAL' },
  { id: '28', code: 'DET', name: 'Determination', category: 'MENTAL' },
  { id: '29', code: 'CON', name: 'Concentration', category: 'MENTAL' },
  { id: '30', code: 'LEA', name: 'Leadership', category: 'MENTAL' },
  { id: '31', code: 'REF', name: 'Reflexes', category: 'GOALKEEPING' },
  { id: '32', code: 'HAN', name: 'Handling', category: 'GOALKEEPING' },
  { id: '33', code: 'AER', name: 'Aerial Reach', category: 'GOALKEEPING' },
  { id: '34', code: 'CMD', name: 'Command Of Area', category: 'GOALKEEPING' },
  { id: '35', code: 'OOO', name: 'One On Ones', category: 'GOALKEEPING' },
  { id: '36', code: 'KIC', name: 'Kicking', category: 'GOALKEEPING' },
  { id: '37', code: 'THR', name: 'Throwing', category: 'GOALKEEPING' },
  { id: '38', code: 'PUN', name: 'Punching', category: 'GOALKEEPING' },
  { id: '39', code: 'RUS', name: 'Rushing Out', category: 'GOALKEEPING' },
  { id: '40', code: 'COM', name: 'Communication', category: 'GOALKEEPING' },
];

const PITCH_POSITION_GROUPS: Record<'GK' | 'DEF' | 'MID' | 'ATT', string[]> = {
  GK: ['GK'],
  DEF: ['LB', 'CB', 'RB', 'SW', 'LWB', 'RWB'],
  MID: ['DM', 'LM', 'CM', 'RM', 'LAM', 'AM', 'RAM'],
  ATT: ['LW', 'ST', 'SS', 'RW'],
};

const PITCH_POSITIONS: Array<{
  code: string;
  x: number;
  y: number;
  group: 'GK' | 'DEF' | 'MID' | 'ATT';
}> = [
  // Attack (FWD)
  { code: 'ST', x: 50, y: 8, group: 'ATT' },
  { code: 'LW', x: 16, y: 15, group: 'ATT' },
  { code: 'SS', x: 50, y: 20, group: 'ATT' },
  { code: 'RW', x: 84, y: 15, group: 'ATT' },
  // Attacking Midfield
  { code: 'LAM', x: 20, y: 32, group: 'MID' },
  { code: 'AM', x: 50, y: 32, group: 'MID' },
  { code: 'RAM', x: 80, y: 32, group: 'MID' },
  // Central Midfield
  { code: 'LM', x: 16, y: 46, group: 'MID' },
  { code: 'CM', x: 50, y: 46, group: 'MID' },
  { code: 'RM', x: 84, y: 46, group: 'MID' },
  // Defensive Midfield & Wingbacks
  { code: 'LWB', x: 16, y: 61, group: 'DEF' },
  { code: 'DM', x: 50, y: 60, group: 'MID' },
  { code: 'RWB', x: 84, y: 61, group: 'DEF' },
  // Defense
  { code: 'LB', x: 18, y: 76, group: 'DEF' },
  { code: 'CB', x: 50, y: 73, group: 'DEF' },
  { code: 'RB', x: 82, y: 76, group: 'DEF' },
  { code: 'SW', x: 50, y: 84, group: 'DEF' },
  // Goalkeeper
  { code: 'GK', x: 50, y: 94, group: 'GK' },
];

const PITCH_POSITION_ALIASES: Record<string, string> = {
  CAM: 'AM',
  CDM: 'DM',
  CF: 'SS',
};

const PITCH_GROUP_COLORS: Record<'GK' | 'DEF' | 'MID' | 'ATT', { border: string; bg: string; color: string }> = {
  GK: { border: 'var(--game-gold-line)', bg: 'var(--game-gold-soft)', color: 'var(--game-gold)' },
  DEF: { border: 'var(--game-info-line)', bg: 'var(--game-info-soft)', color: 'var(--game-info)' },
  MID: { border: 'var(--game-green-line)', bg: 'var(--game-accent-soft)', color: 'var(--game-success)' },
  ATT: { border: 'var(--game-danger-line)', bg: 'var(--game-danger-soft)', color: 'var(--game-danger)' },
};

function parsePositionSelection(raw?: string): string[] {
  if (!raw || raw === 'ALL') return [];
  const validCodes = new Set(PITCH_POSITIONS.map((p) => p.code));
  const out = new Set<string>();
  for (const rawToken of raw.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean)) {
    if (rawToken === 'ALL') continue;
    const token = PITCH_POSITION_ALIASES[rawToken] ?? rawToken;
    if (token === 'FWD') {
      PITCH_POSITION_GROUPS.ATT.forEach((c) => out.add(c));
    } else if (token in PITCH_POSITION_GROUPS) {
      PITCH_POSITION_GROUPS[token as keyof typeof PITCH_POSITION_GROUPS].forEach((c) => out.add(c));
    } else if (validCodes.has(token)) {
      out.add(token);
    }
  }
  return Array.from(out);
}

export const PlayerSkillFilterModal: React.FC<PlayerSkillFilterModalProps> = ({
  isOpen,
  onClose,
  filterOptions,
  currentValues,
  onApply,
  onReset,
  hideStatus = false,
  styleOptions,
  currentStyleId = '',
  onStyleApply,
}) => {
  const { t, language } = useTranslation();

  // Filter States
  const [status, setStatus] = useState<'ALL' | 'FREE' | 'LOAN' | 'TRANSFER'>(currentValues.status || 'ALL');
  const [selectedPositions, setSelectedPositions] = useState<string[]>(() => parsePositionSelection(currentValues.position));
  const [isExpanded, setIsExpanded] = useState(false);
  const [minAge, setMinAge] = useState<number | undefined>(currentValues.minAge);
  const [maxAge, setMaxAge] = useState<number | undefined>(currentValues.maxAge);
  const [minPrice, setMinPrice] = useState<number | undefined>(currentValues.minPrice);
  const [maxPrice, setMaxPrice] = useState<number | undefined>(currentValues.maxPrice);
  const [nationalityId, setNationalityId] = useState<string>(currentValues.nationalityId || '');
  const [minOvr, setMinOvr] = useState<number | undefined>(currentValues.minOvr);
  const [maxOvr, setMaxOvr] = useState<number | undefined>(currentValues.maxOvr);
  const [attributes, setAttributes] = useState<Record<string, number>>({ ...currentValues.attributes });
  const [styleId, setStyleId] = useState(currentStyleId);
  const resolvedStyleOptions = styleOptions?.length ? styleOptions : (filterOptions?.playStyles ?? []);

  // Country Autocomplete State
  const [countrySearchText, setCountrySearchText] = useState('');
  const [isCountryDropdownOpen, setIsCountryDropdownOpen] = useState(false);
  const countryInputRef = useRef<HTMLInputElement>(null);
  const countryDropdownRef = useRef<HTMLDivElement>(null);

  // Sync state khi modal mở
  useEffect(() => {
    if (isOpen) {
      setStatus(currentValues.status || 'ALL');
      setSelectedPositions(parsePositionSelection(currentValues.position));
      setMinAge(currentValues.minAge);
      setMaxAge(currentValues.maxAge);
      setMinPrice(currentValues.minPrice);
      setMaxPrice(currentValues.maxPrice);
      setNationalityId(currentValues.nationalityId || '');
      setMinOvr(currentValues.minOvr);
      setMaxOvr(currentValues.maxOvr);
      setAttributes({ ...currentValues.attributes });
      setStyleId(currentStyleId);
      setCountrySearchText('');
      setIsCountryDropdownOpen(false);
    }
  }, [isOpen, currentValues, currentStyleId]);

  const togglePosition = (code: string) => {
    setSelectedPositions((prev) =>
      prev.includes(code) ? prev.filter((item) => item !== code) : [...prev, code],
    );
  };

  const togglePositionGroup = (groupKey: 'GK' | 'DEF' | 'MID' | 'ATT') => {
    const groupCodes = PITCH_POSITION_GROUPS[groupKey];
    setSelectedPositions((prev) => {
      const allSelected = groupCodes.every((c) => prev.includes(c));
      if (allSelected) {
        return prev.filter((c) => !groupCodes.includes(c));
      }
      return Array.from(new Set([...prev, ...groupCodes]));
    });
  };

  // Handle click outside country dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        countryDropdownRef.current &&
        !countryDropdownRef.current.contains(e.target as Node) &&
        countryInputRef.current &&
        !countryInputRef.current.contains(e.target as Node)
      ) {
        setIsCountryDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const allAttributes = useMemo(() => {
    return filterOptions?.attributes && filterOptions.attributes.length > 0
      ? filterOptions.attributes
      : DEFAULT_ATTRIBUTES;
  }, [filterOptions]);

  const countries = useMemo(() => {
    return filterOptions?.countries || [];
  }, [filterOptions]);

  // Selected Country Object
  const selectedCountry = useMemo(() => {
    if (!nationalityId) return null;
    return countries.find((c) => String(c.id) === String(nationalityId)) || null;
  }, [nationalityId, countries]);

  // Filtered Countries for Search
  const filteredCountries = useMemo(() => {
    if (!countrySearchText.trim()) return countries.slice(0, 30);
    const q = countrySearchText.toLowerCase();
    return countries.filter(
      (c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)
    ).slice(0, 30);
  }, [countries, countrySearchText]);

  // Get localized attribute name
  const getAttrName = (code: string): string => {
    const norm = code.startsWith('GK_') ? code.substring(3) : code;
    return t(`skill.${code}`, t(`skill.${norm}`, ATTRIBUTE_EN_NAMES[code] || code));
  };

  // Tính số lượng bộ lọc đang kích hoạt
  const activeCount = useMemo(() => {
    let count = 0;
    if (status && status !== 'ALL') count++;
    if (selectedPositions.length > 0) count++;
    if (minAge !== undefined || maxAge !== undefined) count++;
    if (minPrice !== undefined || maxPrice !== undefined) count++;
    if (nationalityId) count++;
    if (minOvr !== undefined || maxOvr !== undefined) count++;
    for (const val of Object.values(attributes)) {
      if (val > 0) count++;
    }
    if (resolvedStyleOptions.length > 0 && styleId) count++;
    return count;
  }, [status, selectedPositions, minAge, maxAge, minPrice, maxPrice, nationalityId, minOvr, maxOvr, attributes, resolvedStyleOptions, styleId]);

  if (!isOpen) return null;

  const handleAttrChange = (attrId: string, val: number) => {
    const next = { ...attributes };
    if (val <= 0) {
      delete next[attrId];
    } else {
      next[attrId] = Math.min(99, Math.max(1, val));
    }
    setAttributes(next);
  };

  const handleAddAttribute = (attrId: string) => {
    if (!attrId) return;
    setAttributes((prev) => ({
      ...prev,
      [attrId]: prev[attrId] || 70, // Giá trị mặc định là 70
    }));
  };

  const handleRemoveAttribute = (attrId: string) => {
    const next = { ...attributes };
    delete next[attrId];
    setAttributes(next);
  };

  const handleReset = () => {
    setStatus('ALL');
    setSelectedPositions([]);
    setMinAge(undefined);
    setMaxAge(undefined);
    setMinPrice(undefined);
    setMaxPrice(undefined);
    setNationalityId('');
    setMinOvr(undefined);
    setMaxOvr(undefined);
    setAttributes({});
    setStyleId('');
    onStyleApply?.('');
    setCountrySearchText('');
    onReset();
  };

  const handleApply = () => {
    onStyleApply?.(styleId);
    onApply({
      status,
      position: selectedPositions.join(','),
      minAge,
      maxAge,
      minPrice,
      maxPrice,
      nationalityId: nationalityId || undefined,
      minOvr,
      maxOvr,
      attributes,
    });
    onClose();
  };

  // Group attributes by category for dropdown
  const groupedAttributes = {
    PHYSICAL: allAttributes.filter((a) => a.category === 'PHYSICAL'),
    TECHNICAL: allAttributes.filter((a) => a.category === 'TECHNICAL'),
    MENTAL: allAttributes.filter((a) => a.category === 'MENTAL'),
    GOALKEEPING: allAttributes.filter((a) => a.category === 'GOALKEEPING'),
  };

  const selectedAttrIds = Object.keys(attributes);

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: 'var(--game-scrim)',
        backdropFilter: 'blur(5px)',
        WebkitBackdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 99999,
        padding: '1rem',
        margin: 0,
        animation: 'fadeIn 0.15s ease-out',
      }}
    >
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: isExpanded ? '98vw' : '1240px',
          width: isExpanded ? '98vw' : '96vw',
          maxHeight: isExpanded ? '96vh' : '91vh',
          display: 'flex',
          flexDirection: 'column',
          padding: 0,
          overflow: 'hidden',
          borderRadius: '16px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
          border: '1px solid var(--game-line-strong)',
          background: 'var(--game-surface)',
          fontFamily: 'var(--font-body, -apple-system, sans-serif)',
          animation: 'scaleUp 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
          transition: 'max-width 0.2s ease, width 0.2s ease, max-height 0.2s ease',
        }}
      >
        <style>{`
          .fc-filter-split-body {
            display: grid;
            grid-template-columns: minmax(320px, 380px) minmax(0, 1fr);
            gap: 1.25rem;
            align-items: start;
          }
          @media (max-width: 920px) {
            .fc-filter-split-body {
              grid-template-columns: 1fr;
            }
          }
        `}</style>
        {/* 1. Header Modal - Daylight Stadium Theme */}
        <div
          style={{
            padding: '1.15rem 1.75rem',
            background: 'var(--game-surface)',
            borderBottom: '1.5px solid var(--game-line)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: '12px',
                background: 'var(--game-accent-soft)',
                border: '1px solid var(--game-green-line)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--game-accent)',
                boxShadow: '0 2px 6px rgba(22, 163, 74, 0.15)',
              }}
            >
              <SlidersHorizontal size={20} />
            </div>
            <div>
              <div style={{ fontSize: '1.2rem', fontWeight: 800, fontFamily: 'var(--font-game, "Chakra Petch", sans-serif)', color: 'var(--game-ink)', letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <span>{t('skill_modal.title', 'Bộ Lọc Nâng Cao & Kỹ Năng')}</span>
                {activeCount > 0 && (
                  <span
                    style={{
                      fontSize: '0.75rem',
                      background: 'var(--game-gold-soft)',
                      border: '1px solid var(--game-gold-line)',
                      color: 'var(--game-gold)',
                      padding: '2px 8px',
                      borderRadius: '12px',
                      fontWeight: 800,
                      fontFamily: 'var(--font-game, "Chakra Petch", sans-serif)',
                    }}
                  >
                    {t('skill_modal.active_count', '{count} đang chọn').replace('{count}', String(activeCount))}
                  </span>
                )}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--game-muted)', marginTop: '2px' }}>
                {t('skill_modal.subtitle', 'Thiết lập tiêu chuẩn tuyển trạch chi tiết theo 40 chỉ số FM, tuổi, giá và quốc tịch')}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={() => setIsExpanded((prev) => !prev)}
              className="cursor-pointer"
              title={isExpanded ? t('common.collapse', 'Thu gọn') : t('common.expand', 'Mở rộng')}
              style={{
                background: 'var(--game-raised)',
                border: '1px solid var(--game-line)',
                borderRadius: '8px',
                width: 32,
                height: 32,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--game-muted)',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'var(--game-accent-soft)';
                e.currentTarget.style.borderColor = 'var(--game-green-line)';
                e.currentTarget.style.color = 'var(--game-accent)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'var(--game-raised)';
                e.currentTarget.style.borderColor = 'var(--game-line)';
                e.currentTarget.style.color = 'var(--game-muted)';
              }}
            >
              {isExpanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            </button>
            <button
              onClick={onClose}
              className="cursor-pointer"
              style={{
                background: 'var(--game-raised)',
                border: '1px solid var(--game-line)',
                borderRadius: '8px',
                width: 32,
                height: 32,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--game-muted)',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'var(--game-danger-soft)';
                e.currentTarget.style.borderColor = 'var(--game-danger-line)';
                e.currentTarget.style.color = 'var(--game-danger)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'var(--game-raised)';
                e.currentTarget.style.borderColor = 'var(--game-line)';
                e.currentTarget.style.color = 'var(--game-muted)';
              }}
            >
              <X size={17} />
            </button>
          </div>
        </div>

        {/* 2. Body 2 Cột: Trái = Sa Bàn Vị Trí (Chọn Nhiều), Phải = Các Tiêu Chí Còn Lại */}
        <div
          className="fc-filter-split-body"
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '1.35rem 1.6rem',
            background: 'var(--game-input)',
          }}
        >
          {/* CỘT TRÁI: SA BÀN VỊ TRÍ (TACTICAL PITCH MULTI-SELECT) */}
          <div
            style={{
              background: 'var(--game-surface)',
              borderRadius: '14px',
              padding: '1.15rem',
              border: '1px solid var(--game-line)',
              boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
              position: 'sticky',
              top: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.8rem' }}>
              <div style={{ fontSize: '0.88rem', fontWeight: 800, fontFamily: 'var(--font-game, "Chakra Petch", sans-serif)', color: 'var(--game-ink)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ width: 26, height: 26, borderRadius: '6px', background: 'var(--game-accent-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--game-accent)' }}>
                  <UserCheck size={15} />
                </div>
                <span>{t('skill_modal.position_label', 'Vị Trí Thi Đấu')}</span>
              </div>
              {selectedPositions.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setSelectedPositions([])}
                  style={{
                    fontSize: '0.73rem',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '999px',
                    border: '1px solid var(--game-danger-line)',
                    background: 'var(--game-danger-soft)',
                    color: 'var(--game-danger)',
                    cursor: 'pointer',
                  }}
                >
                  {selectedPositions.length} · ✕
                </button>
              ) : (
                <span
                  style={{
                    fontSize: '0.73rem',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '999px',
                    background: 'var(--game-raised)',
                    color: 'var(--game-muted)',
                    border: '1px solid var(--game-line)',
                  }}
                >
                  {t('common.all_positions', 'Tất cả vị trí')}
                </span>
              )}
            </div>

            {/* Quick-toggle position line buttons */}
            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
              <button
                type="button"
                onClick={() => setSelectedPositions([])}
                style={{
                  padding: '0.3rem 0.6rem',
                  borderRadius: '7px',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  border: selectedPositions.length === 0 ? '1.5px solid var(--game-ink)' : '1px solid var(--game-line)',
                  background: selectedPositions.length === 0 ? 'var(--game-raised)' : 'var(--game-surface)',
                  color: selectedPositions.length === 0 ? 'var(--game-ink)' : 'var(--game-muted)',
                  cursor: 'pointer',
                }}
              >
                {t('common.all', 'Tất cả')}
              </button>
              {(['GK', 'DEF', 'MID', 'ATT'] as const).map((groupKey) => {
                const groupCodes = PITCH_POSITION_GROUPS[groupKey];
                const allActive = groupCodes.every((c) => selectedPositions.includes(c));
                const someActive = groupCodes.some((c) => selectedPositions.includes(c));
                const theme = PITCH_GROUP_COLORS[groupKey];
                return (
                  <button
                    key={groupKey}
                    type="button"
                    onClick={() => togglePositionGroup(groupKey)}
                    style={{
                      padding: '0.3rem 0.6rem',
                      borderRadius: '7px',
                      fontSize: '0.74rem',
                      fontWeight: 800,
                      fontFamily: 'var(--font-game, "Chakra Petch", sans-serif)',
                      border: allActive || someActive ? `1.5px solid ${theme.color}` : `1px solid ${theme.border}`,
                      background: allActive ? theme.bg : 'var(--game-surface)',
                      color: allActive || someActive ? theme.color : 'var(--game-text)',
                      cursor: 'pointer',
                      transition: 'all 0.14s ease',
                    }}
                  >
                    {groupKey}
                  </button>
                );
              })}
            </div>

            {/* Interactive Tactical Football Pitch */}
            <div
              style={{
                position: 'relative',
                width: '100%',
                aspectRatio: '3 / 4.35',
                minHeight: '475px',
                borderRadius: '12px',
                overflow: 'hidden',
                border: '1.5px solid rgba(74, 222, 128, 0.25)',
                background:
                  'repeating-linear-gradient(180deg, rgba(22, 101, 52, 0.42) 0px, rgba(22, 101, 52, 0.42) 38px, rgba(20, 83, 45, 0.56) 38px, rgba(20, 83, 45, 0.56) 76px)',
                boxShadow: 'inset 0 0 24px rgba(0, 0, 0, 0.35)',
              }}
            >
              {/* Pitch SVG Markings */}
              <svg
                viewBox="0 0 300 400"
                preserveAspectRatio="none"
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  pointerEvents: 'none',
                }}
              >
                <g stroke="rgba(255,255,255,0.22)" strokeWidth="1.6" fill="none">
                  <rect x="12" y="12" width="276" height="376" rx="4" />
                  <line x1="12" y1="200" x2="288" y2="200" />
                  <circle cx="150" cy="200" r="36" />
                  <circle cx="150" cy="200" r="2.5" fill="rgba(255,255,255,0.35)" />
                  {/* Top Penalty Box */}
                  <rect x="72" y="12" width="156" height="58" />
                  <rect x="110" y="12" width="80" height="22" />
                  <path d="M 118 70 A 38 38 0 0 0 182 70" />
                  {/* Bottom Penalty Box */}
                  <rect x="72" y="330" width="156" height="58" />
                  <rect x="110" y="366" width="80" height="22" />
                  <path d="M 118 330 A 38 38 0 0 1 182 330" />
                </g>
              </svg>

              {/* Circular Multi-Select Position Nodes */}
              {PITCH_POSITIONS.map((pos) => {
                const isSelected = selectedPositions.includes(pos.code);
                const theme = PITCH_GROUP_COLORS[pos.group];
                return (
                  <button
                    key={pos.code}
                    type="button"
                    onClick={() => togglePosition(pos.code)}
                    aria-pressed={isSelected}
                    title={pos.code}
                    style={{
                      position: 'absolute',
                      left: `${pos.x}%`,
                      top: `${pos.y}%`,
                      transform: 'translate(-50%, -50%)',
                      width: '41px',
                      height: '41px',
                      borderRadius: '50%',
                      border: isSelected ? '2px solid #a3e635' : `1.5px solid ${theme.border}`,
                      background: isSelected
                        ? 'linear-gradient(135deg, #22c55e, #15803d)'
                        : 'rgba(13, 24, 18, 0.82)',
                      color: isSelected ? '#ffffff' : '#e2e8f0',
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      fontFamily: 'var(--font-game, "Chakra Petch", sans-serif)',
                      letterSpacing: '0.02em',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      boxShadow: isSelected
                        ? '0 0 0 3px rgba(163, 230, 53, 0.28), 0 6px 14px rgba(0, 0, 0, 0.45)'
                        : '0 3px 8px rgba(0, 0, 0, 0.35)',
                      transition: 'all 0.14s ease',
                      padding: 0,
                    }}
                  >
                    <span>{pos.code}</span>
                    {isSelected && (
                      <span
                        style={{
                          position: 'absolute',
                          top: '-4px',
                          right: '-4px',
                          width: '18px',
                          height: '18px',
                          borderRadius: '50%',
                          background: '#a3e635',
                          color: '#052e16',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: '0 1px 4px rgba(0,0,0,0.45)',
                        }}
                      >
                        <Check size={11} strokeWidth={3} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Selected Positions Chip Summary */}
            {selectedPositions.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.8rem' }}>
                {selectedPositions.map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => togglePosition(code)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '2px 8px',
                      borderRadius: '999px',
                      fontSize: '0.73rem',
                      fontWeight: 800,
                      fontFamily: 'var(--font-game, "Chakra Petch", sans-serif)',
                      background: 'var(--game-accent-soft)',
                      border: '1px solid var(--game-green-line)',
                      color: 'var(--game-accent)',
                      cursor: 'pointer',
                    }}
                  >
                    <span>{code}</span>
                    <X size={11} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* CỘT PHẢI: TẤT CẢ CÁC TIÊU CHÍ LỌC CÒN LẠI */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem', minWidth: 0 }}>
            {/* SECTION 1: TÌNH TRẠNG & PHONG CÁCH THI ĐẤU */}
            {(!hideStatus || resolvedStyleOptions.length > 0) && (
              <div
                style={{
                  background: 'var(--game-surface)',
                  borderRadius: '12px',
                  padding: '1.15rem',
                  border: '1px solid var(--game-line)',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1rem',
                }}
              >
                <div style={{ fontSize: '0.88rem', fontWeight: 800, fontFamily: 'var(--font-game, "Chakra Petch", sans-serif)', color: 'var(--game-ink)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ width: 26, height: 26, borderRadius: '6px', background: 'var(--game-accent-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--game-accent)' }}>
                    <Sparkles size={15} />
                  </div>
                  <span>{t('skill_modal.section_status_style', '1. Tình Trạng & Phong Cách Thi Đấu')}</span>
                </div>

                {/* Status Pills */}
                {!hideStatus && (
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--game-muted)', display: 'block', marginBottom: '0.45rem' }}>
                      {t('skill_modal.status_label', 'Tình trạng chuyển nhượng')}:
                    </label>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      {[
                        { value: 'ALL', label: t('common.all_statuses', 'Tất cả trạng thái'), activeBg: 'var(--game-raised)', activeBorder: 'var(--game-line-active)', activeColor: 'var(--game-ink)' },
                        { value: 'FREE', label: `🟢 ${t('transfers.status_free', 'Tự do (Free Agent)')}`, activeBg: 'var(--game-accent-soft)', activeBorder: 'var(--game-success)', activeColor: 'var(--game-accent)' },
                        { value: 'LOAN', label: `🟡 ${t('transfers.status_loan', 'Cho mượn (Loan)')}`, activeBg: 'var(--game-gold-soft)', activeBorder: 'var(--game-gold)', activeColor: 'var(--game-gold)' },
                        { value: 'TRANSFER', label: `🔵 ${t('market.status_transfer', 'Niêm yết bán (Transfer)')}`, activeBg: 'var(--game-info-soft)', activeBorder: 'var(--game-info)', activeColor: 'var(--game-info)' },
                      ].map((st) => {
                        const isSelected = status === st.value;
                        return (
                          <button
                            key={st.value}
                            type="button"
                            onClick={() => setStatus(st.value as any)}
                            style={{
                              padding: '0.42rem 0.85rem',
                              borderRadius: '8px',
                              fontSize: '0.8rem',
                              fontWeight: 700,
                              border: isSelected ? `2px solid ${st.activeBorder}` : '1px solid var(--game-line-strong)',
                              background: isSelected ? st.activeBg : 'var(--game-surface)',
                              color: isSelected ? st.activeColor : 'var(--game-text)',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease',
                              boxShadow: isSelected ? '0 2px 4px rgba(0, 0, 0, 0.06)' : 'none',
                            }}
                          >
                            {st.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {resolvedStyleOptions.length > 0 && (
                  <div style={{ maxWidth: '460px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.4rem', color: 'var(--game-muted)', fontSize: '0.78rem', fontWeight: 700 }}>
                      <Sparkles size={14} color="var(--game-accent)" />
                      <span>{t('scouting.playStyle', 'Phong cách thi đấu')}:</span>
                    </label>
                    <select
                      value={styleId}
                      onChange={event => setStyleId(event.target.value)}
                      style={{
                        width: '100%',
                        minWidth: 0,
                        boxSizing: 'border-box',
                        border: '1px solid var(--game-line-strong)',
                        borderRadius: '8px',
                        padding: '0.6rem 0.75rem',
                        background: 'var(--game-raised)',
                        color: 'var(--game-ink)',
                        font: 'inherit',
                        fontSize: '0.82rem',
                      }}
                    >
                      <option value="">{t('scouting.anyStyle', 'Bất kỳ phong cách')}</option>
                      {resolvedStyleOptions.map(style => (
                        <option key={style.id} value={style.id}>
                          {language === 'vi' ? style.name_vi : style.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

          {/* SECTION 2: QUỐC GIA & THÔNG SỐ CƠ BẢN (TUỔI, OVR, GIÁ) */}
          <div
            style={{
              background: 'var(--game-surface)',
              borderRadius: '12px',
              padding: '1.2rem',
              border: '1px solid var(--game-line)',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ fontSize: '0.88rem', fontWeight: 800, fontFamily: 'var(--font-game, "Chakra Petch", sans-serif)', color: 'var(--game-ink)', marginBottom: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{ width: 26, height: 26, borderRadius: '6px', background: 'var(--game-info-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--game-info)' }}>
                <Globe size={16} />
              </div>
              <span>{t('skill_modal.section_general', '2. Quốc Gia & Thông Số Cơ Bản')}</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '1rem' }}>
              {/* Quốc Gia (Searchable Input) */}
              <div style={{ position: 'relative' }}>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--game-muted)', display: 'block', marginBottom: '0.4rem' }}>
                  {t('skill_modal.nationality_label', 'Quốc tịch / Quốc gia')}:
                </label>

                {selectedCountry ? (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: 'var(--game-input)',
                      border: '1.5px solid var(--game-line-strong)',
                      borderRadius: '8px',
                      padding: '0.45rem 0.75rem',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      {selectedCountry.flag_url && (
                        <img
                          src={selectedCountry.flag_url}
                          alt={selectedCountry.name}
                          style={{ width: 22, height: 16, objectFit: 'cover', borderRadius: '3px', boxShadow: '0 1px 2px rgba(0,0,0,0.1)' }}
                        />
                      )}
                      <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--game-ink)' }}>
                        {selectedCountry.name} ({selectedCountry.code})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setNationalityId('');
                        setCountrySearchText('');
                      }}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--game-danger)',
                        cursor: 'pointer',
                        padding: '2px',
                        display: 'flex',
                        alignItems: 'center',
                      }}
                      title={t('skill_modal.clear_country', 'Xóa chọn quốc gia')}
                    >
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <div style={{ position: 'relative' }}>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <Search size={15} style={{ position: 'absolute', left: '10px', color: 'var(--game-dim)' }} />
                      <input
                        ref={countryInputRef}
                        type="text"
                        placeholder={t('skill_modal.search_country_placeholder', 'Nhập tìm quốc gia (vd: Việt Nam, Anh, Pháp...)')}
                        value={countrySearchText}
                        onChange={(e) => {
                          setCountrySearchText(e.target.value);
                          setIsCountryDropdownOpen(true);
                        }}
                        onFocus={() => setIsCountryDropdownOpen(true)}
                        style={{
                          width: '100%',
                          padding: '0.5rem 0.75rem 0.5rem 2.1rem',
                          borderRadius: '8px',
                          border: '1.5px solid var(--game-line-strong)',
                          fontSize: '0.85rem',
                          background: 'var(--game-surface)',
                          outline: 'none',
                          color: 'var(--game-ink)',
                        }}
                      />
                    </div>

                    {isCountryDropdownOpen && (
                      <div
                        ref={countryDropdownRef}
                        style={{
                          position: 'absolute',
                          top: '105%',
                          left: 0,
                          right: 0,
                          maxHeight: '210px',
                          overflowY: 'auto',
                          background: 'var(--game-surface)',
                          border: '1px solid var(--game-line-strong)',
                          borderRadius: '8px',
                          boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                          zIndex: 100,
                        }}
                      >
                        {filteredCountries.length === 0 ? (
                          <div style={{ padding: '0.75rem', fontSize: '0.82rem', color: 'var(--game-dim)', textAlign: 'center' }}>
                            {t('skill_modal.no_countries_found', 'Không tìm thấy quốc gia phù hợp')}
                          </div>
                        ) : (
                          filteredCountries.map((c) => (
                            <div
                              key={c.id}
                              onClick={() => {
                                setNationalityId(String(c.id));
                                setIsCountryDropdownOpen(false);
                                setCountrySearchText('');
                              }}
                              style={{
                                padding: '0.5rem 0.75rem',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.6rem',
                                cursor: 'pointer',
                                fontSize: '0.83rem',
                                borderBottom: '1px solid var(--game-line)',
                                transition: 'background 0.15s',
                              }}
                              onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--game-input)')}
                              onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--game-surface)')}
                            >
                              {c.flag_url && (
                                <img
                                  src={c.flag_url}
                                  alt={c.name}
                                  style={{ width: 20, height: 14, objectFit: 'cover', borderRadius: '2px' }}
                                />
                              )}
                              <span style={{ fontWeight: 600, color: 'var(--game-ink)' }}>{c.name}</span>
                              <span style={{ fontSize: '0.72rem', color: 'var(--game-dim)', marginLeft: 'auto' }}>{c.code}</span>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Chỉ số OVR (Min - Max) */}
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--game-muted)', display: 'block', marginBottom: '0.4rem' }}>
                  {t('skill_modal.ovr_range_label', 'Chỉ số OVR (Tổng thể)')}:
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="number"
                    min={40}
                    max={99}
                    placeholder={`${t('common.min', 'Tối thiểu')} (40)`}
                    value={minOvr ?? ''}
                    onChange={(e) => setMinOvr(e.target.value ? Number(e.target.value) : undefined)}
                    style={{
                      width: '100%',
                      padding: '0.45rem 0.6rem',
                      borderRadius: '8px',
                      border: '1.5px solid var(--game-line-strong)',
                      fontSize: '0.85rem',
                      fontFamily: 'var(--font-game, "Chakra Petch", sans-serif)',
                      fontWeight: 700,
                    }}
                  />
                  <span style={{ color: 'var(--game-dim)', fontWeight: 600 }}>-</span>
                  <input
                    type="number"
                    min={40}
                    max={99}
                    placeholder={`${t('common.max', 'Tối đa')} (99)`}
                    value={maxOvr ?? ''}
                    onChange={(e) => setMaxOvr(e.target.value ? Number(e.target.value) : undefined)}
                    style={{
                      width: '100%',
                      padding: '0.45rem 0.6rem',
                      borderRadius: '8px',
                      border: '1.5px solid var(--game-line-strong)',
                      fontSize: '0.85rem',
                      fontFamily: 'var(--font-game, "Chakra Petch", sans-serif)',
                      fontWeight: 700,
                    }}
                  />
                </div>
              </div>

              {/* Tuổi (Min - Max) */}
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--game-muted)', display: 'block', marginBottom: '0.4rem' }}>
                  {t('skill_modal.age_range_label', 'Độ tuổi (Năm)')}:
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="number"
                    min={15}
                    max={45}
                    placeholder={`${t('common.min', 'Tối thiểu')} (15)`}
                    value={minAge ?? ''}
                    onChange={(e) => setMinAge(e.target.value ? Number(e.target.value) : undefined)}
                    style={{
                      width: '100%',
                      padding: '0.45rem 0.6rem',
                      borderRadius: '8px',
                      border: '1.5px solid var(--game-line-strong)',
                      fontSize: '0.85rem',
                      fontFamily: 'var(--font-game, "Chakra Petch", sans-serif)',
                      fontWeight: 700,
                    }}
                  />
                  <span style={{ color: 'var(--game-dim)', fontWeight: 600 }}>-</span>
                  <input
                    type="number"
                    min={15}
                    max={45}
                    placeholder={`${t('common.max', 'Tối đa')} (45)`}
                    value={maxAge ?? ''}
                    onChange={(e) => setMaxAge(e.target.value ? Number(e.target.value) : undefined)}
                    style={{
                      width: '100%',
                      padding: '0.45rem 0.6rem',
                      borderRadius: '8px',
                      border: '1.5px solid var(--game-line-strong)',
                      fontSize: '0.85rem',
                      fontFamily: 'var(--font-game, "Chakra Petch", sans-serif)',
                      fontWeight: 700,
                    }}
                  />
                </div>
              </div>

              {/* Mức giá (Min - Max) */}
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--game-muted)', display: 'block', marginBottom: '0.4rem' }}>
                  {t('skill_modal.price_range_label', 'Giá chuyển nhượng (€)')}:
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="number"
                    step={500000}
                    placeholder={`${t('common.min', 'Tối thiểu')} (€)`}
                    value={minPrice ?? ''}
                    onChange={(e) => setMinPrice(e.target.value ? Number(e.target.value) : undefined)}
                    style={{
                      width: '100%',
                      padding: '0.45rem 0.6rem',
                      borderRadius: '8px',
                      border: '1.5px solid var(--game-line-strong)',
                      fontSize: '0.85rem',
                      fontFamily: 'var(--font-game, "Chakra Petch", sans-serif)',
                      fontWeight: 700,
                    }}
                  />
                  <span style={{ color: 'var(--game-dim)', fontWeight: 600 }}>-</span>
                  <input
                    type="number"
                    step={500000}
                    placeholder={`${t('common.max', 'Tối đa')} (€)`}
                    value={maxPrice ?? ''}
                    onChange={(e) => setMaxPrice(e.target.value ? Number(e.target.value) : undefined)}
                    style={{
                      width: '100%',
                      padding: '0.45rem 0.6rem',
                      borderRadius: '8px',
                      border: '1.5px solid var(--game-line-strong)',
                      fontSize: '0.85rem',
                      fontFamily: 'var(--font-game, "Chakra Petch", sans-serif)',
                      fontWeight: 700,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 3: YÊU CẦU CHỈ SỐ KỸ NĂNG */}
          <div
            style={{
              background: 'var(--game-surface)',
              borderRadius: '12px',
              padding: '1.2rem',
              border: '1px solid var(--game-line)',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ fontSize: '0.88rem', fontWeight: 800, fontFamily: 'var(--font-game, "Chakra Petch", sans-serif)', color: 'var(--game-ink)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ width: 26, height: 26, borderRadius: '6px', background: 'var(--game-gold-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--game-gold)' }}>
                  <Zap size={16} />
                </div>
                <span>{t('skill_modal.section_attributes', '3. Lọc Chỉ Số Kỹ Năng Chi Tiết (Attributes)')}</span>
                {selectedAttrIds.length > 0 && (
                  <span style={{ fontSize: '0.75rem', background: 'var(--game-info-soft)', color: 'var(--game-info)', padding: '2px 8px', borderRadius: '10px', fontWeight: 800, fontFamily: 'var(--font-game, "Chakra Petch", sans-serif)' }}>
                    {t('skill_modal.selected_skills_count', '{count} kỹ năng').replace('{count}', String(selectedAttrIds.length))}
                  </span>
                )}
              </div>

              {/* Dropdown Chọn Thêm Kỹ Năng */}
              <div style={{ minWidth: 260, maxWidth: 360, width: '100%' }}>
                <select
                  value=""
                  onChange={(e) => handleAddAttribute(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.45rem 0.75rem',
                    borderRadius: '8px',
                    border: '1.5px dashed var(--game-success)',
                    background: 'var(--game-accent-soft)',
                    color: 'var(--game-accent)',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    outline: 'none',
                  }}
                >
                  <option value="" disabled>
                    ➕ {t('skill_modal.select_skill_to_add', 'Chọn kỹ năng để thêm vào bộ lọc...')}
                  </option>

                  <optgroup label={`⚡ ${t('skill_modal.tab_physical', 'Thể Chất (Physical)')}`}>
                    {groupedAttributes.PHYSICAL.map((a) => (
                      <option key={a.id} value={a.id} disabled={Boolean(attributes[a.id])}>
                        {getAttrName(a.code)} ({a.code}) {attributes[a.id] ? `(${t('skill_modal.already_selected', '✓ Đã chọn')})` : ''}
                      </option>
                    ))}
                  </optgroup>

                  <optgroup label={`🎯 ${t('skill_modal.tab_tech', 'Kỹ Thuật (Technical)')}`}>
                    {groupedAttributes.TECHNICAL.map((a) => (
                      <option key={a.id} value={a.id} disabled={Boolean(attributes[a.id])}>
                        {getAttrName(a.code)} ({a.code}) {attributes[a.id] ? `(${t('skill_modal.already_selected', '✓ Đã chọn')})` : ''}
                      </option>
                    ))}
                  </optgroup>

                  <optgroup label={`🧠 ${t('skill_modal.tab_mental', 'Tinh Thần (Mental)')}`}>
                    {groupedAttributes.MENTAL.map((a) => (
                      <option key={a.id} value={a.id} disabled={Boolean(attributes[a.id])}>
                        {getAttrName(a.code)} ({a.code}) {attributes[a.id] ? `(${t('skill_modal.already_selected', '✓ Đã chọn')})` : ''}
                      </option>
                    ))}
                  </optgroup>

                  <optgroup label={`🧤 ${t('skill_modal.tab_gk', 'Thủ Môn (Goalkeeping)')}`}>
                    {groupedAttributes.GOALKEEPING.map((a) => (
                      <option key={a.id} value={a.id} disabled={Boolean(attributes[a.id])}>
                        {getAttrName(a.code)} ({a.code}) {attributes[a.id] ? `(${t('skill_modal.already_selected', '✓ Đã chọn')})` : ''}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>
            </div>

            {/* Danh sách các kỹ năng đã chọn */}
            {selectedAttrIds.length === 0 ? (
              <div
                style={{
                  padding: '1.5rem',
                  borderRadius: '10px',
                  background: 'var(--game-input)',
                  border: '1.5px dashed var(--game-line-strong)',
                  textAlign: 'center',
                  color: 'var(--game-muted)',
                  fontSize: '0.83rem',
                }}
              >
                {t('skill_modal.no_skill_selected_hint', 'Chưa có kỹ năng nào được chọn. Hãy chọn một kỹ năng từ menu trên để đặt yêu cầu điểm số tối thiểu (ví dụ: Tốc độ ≥ 80, Dứt điểm ≥ 75).')}
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '0.75rem' }}>
                {selectedAttrIds.map((attrId) => {
                  const attrObj = allAttributes.find((a) => String(a.id) === String(attrId));
                  const currentVal = attributes[attrId] || 70;
                  const code = attrObj?.code || 'SKILL';
                  const name = attrObj ? getAttrName(attrObj.code) : code;
                  const category = attrObj?.category || 'PHYSICAL';

                  const categoryColor =
                    category === 'PHYSICAL'
                      ? 'var(--game-orange)'
                      : category === 'TECHNICAL'
                      ? 'var(--game-info)'
                      : category === 'MENTAL'
                      ? 'var(--game-violet)'
                      : 'var(--game-gold)';

                  const categoryBg =
                    category === 'PHYSICAL'
                      ? 'var(--game-orange-soft)'
                      : category === 'TECHNICAL'
                      ? 'var(--game-info-soft)'
                      : category === 'MENTAL'
                      ? 'var(--game-violet-soft)'
                      : 'var(--game-gold-soft)';

                  return (
                    <div
                      key={attrId}
                      style={{
                        padding: '0.75rem 1rem',
                        borderRadius: '10px',
                        background: 'var(--game-surface)',
                        border: '1.5px solid var(--game-line)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.45rem',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span
                            style={{
                              fontSize: '0.72rem',
                              fontWeight: 800,
                              fontFamily: 'var(--font-game, "Chakra Petch", sans-serif)',
                              color: categoryColor,
                              background: categoryBg,
                              border: `1px solid color-mix(in srgb, ${categoryColor} 32%, transparent)`,
                              padding: '2px 6px',
                              borderRadius: '4px',
                            }}
                          >
                            {code}
                          </span>
                          <span style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--game-ink)' }}>{name}</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveAttribute(attrId)}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--game-dim)',
                            cursor: 'pointer',
                            padding: '3px',
                            borderRadius: '4px',
                            display: 'flex',
                            alignItems: 'center',
                            transition: 'all 0.15s ease',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.color = 'var(--game-danger)';
                            e.currentTarget.style.background = 'var(--game-danger-soft)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.color = 'var(--game-dim)';
                            e.currentTarget.style.background = 'transparent';
                          }}
                          title={t('skill_modal.remove_skill_tooltip', 'Xóa chỉ số này')}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>

                      {/* Slider + Number Input */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                        <input
                          type="range"
                          min={1}
                          max={99}
                          value={currentVal}
                          onChange={(e) => handleAttrChange(attrId, Number(e.target.value))}
                          style={{
                            flex: 1,
                            accentColor: categoryColor,
                            cursor: 'pointer',
                          }}
                        />

                        <input
                          type="number"
                          min={1}
                          max={99}
                          value={currentVal}
                          onChange={(e) => handleAttrChange(attrId, Number(e.target.value))}
                          style={{
                            width: '56px',
                            padding: '0.25rem 0.35rem',
                            borderRadius: '6px',
                            border: `1.5px solid color-mix(in srgb, ${categoryColor} 45%, transparent)`,
                            fontWeight: 800,
                            fontFamily: 'var(--font-game, "Chakra Petch", sans-serif)',
                            fontSize: '0.9rem',
                            textAlign: 'center',
                            color: categoryColor,
                            background: categoryBg,
                            outline: 'none',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          </div>
        </div>

        {/* 3. Footer Modal */}
        <div
          style={{
            padding: '1rem 1.75rem',
            background: 'var(--game-surface)',
            borderTop: '1.5px solid var(--game-line)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
          }}
        >
          <button
            type="button"
            onClick={handleReset}
            style={{
              padding: '0.55rem 1rem',
              borderRadius: '8px',
              border: '1px solid var(--game-line-strong)',
              background: 'var(--game-input)',
              color: 'var(--game-muted)',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'var(--game-raised)';
              e.currentTarget.style.color = 'var(--game-ink)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'var(--game-input)';
              e.currentTarget.style.color = 'var(--game-muted)';
            }}
          >
            <RotateCcw size={15} />
            <span>{t('skill_modal.reset_all', 'Đặt lại tất cả')}</span>
          </button>

          <div style={{ display: 'flex', gap: '0.65rem' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '0.55rem 1.15rem',
                borderRadius: '8px',
                border: '1px solid var(--game-line-strong)',
                background: 'var(--game-surface)',
                color: 'var(--game-text)',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'var(--game-raised)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'var(--game-surface)';
              }}
            >
              {t('common.cancel', 'Hủy')}
            </button>

            <button
              type="button"
              onClick={handleApply}
              className="game-action game-action-primary"
            >
              <Check size={16} />
              <span>{t('skill_modal.apply_filters_btn', 'Áp Dụng Bộ Lọc')}</span>
              {activeCount > 0 && (
                <span
                  style={{
                    background: 'rgba(255, 255, 255, 0.25)',
                    padding: '1px 6px',
                    borderRadius: '10px',
                    fontSize: '0.75rem',
                  }}
                >
                  {activeCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
