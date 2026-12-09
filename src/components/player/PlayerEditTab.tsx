import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from '../../i18n';
import { playerEditApi, type PlayerEditInput, type PlayerEditOptions, type PlayerEditResult, type PreferredFoot } from '../../services/player-edit.service';
import { NumberInput } from '../common/NumberInput';
import './PlayerEditTab.css';

export function PlayerEditTab({ playerId, onSaved }: { playerId: string; onSaved: (result: PlayerEditResult) => void }) {
  const { t } = useTranslation();
  const [options, setOptions] = useState<PlayerEditOptions | null>(null);
  const [number, setNumber] = useState(0);
  const [foot, setFoot] = useState<PreferredFoot>('RIGHT');
  const [height, setHeight] = useState(0);
  const [weight, setWeight] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState<number | null>(null);
  const [revision, setRevision] = useState(0);
  const alive = useRef(true);
  const submitting = useRef(false);

  useEffect(() => {
    alive.current = true;
    let active = true;
    playerEditApi.getOptions(playerId).then(result => {
      if (!active) return;
      setOptions(result);
      setNumber(result.player.squad_number ?? 0);
      setFoot(result.player.preferred_foot);
      setHeight(result.player.height);
      setWeight(result.player.weight);
    }).catch(() => { if (active) setError('load'); });
    return () => { active = false; alive.current = false; };
  }, [playerId, revision]);

  if (!options) return <div className="player-edit-tab">
    {error ? <p role="alert">{t('player_edit.load_error')} <button type="button" className="btn btn-outline" onClick={() => { setError(''); setRevision(value => value + 1); }}>{t('club_news.retry')}</button></p>
      : <p role="status">{t('common.loading')}</p>}
  </div>;

  const base = options.player;
  const input: PlayerEditInput = {};
  if (number > 0 && number !== base.squad_number) input.squadNumber = number;
  if (foot !== base.preferred_foot) input.preferredFoot = foot;
  if (height !== base.height) input.height = height;
  if (weight !== base.weight) input.weight = weight;
  const cost = (input.preferredFoot !== undefined ? options.costs.preferredFoot : 0)
    + (input.height !== undefined ? options.costs.height : 0)
    + (input.weight !== undefined ? options.costs.weight : 0);
  const validPhysical = [input.height, input.weight].every(value => value === undefined || Number.isFinite(value) && value >= 1 && value <= 999.99 && Math.abs(value * 100 - Math.round(value * 100)) < 1e-8);
  const dirty = Object.keys(input).length > 0;
  const owners = options.teammates.filter(teammate => teammate.id !== playerId && teammate.squad_number === number);
  const youth = ['YOUTH_U19', 'YOUTH_U21'].includes(base.squad_type);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting.current || !dirty || !validPhysical || cost > options.gold) return;
    submitting.current = true;
    setSaving(true); setError(''); setSuccess(null);
    try {
      const result = await playerEditApi.save(playerId, input);
      // Refresh the parent even if the editor was closed while saving.
      onSaved(result);
      if (!alive.current) return;
      setOptions(current => current ? {
        ...current, player: result.player, gold: result.gold,
        teammates: current.teammates.map(teammate => teammate.id === result.player.id
          ? { ...teammate, squad_number: result.player.squad_number }
          : teammate.id === result.swappedPlayer?.id ? { ...teammate, squad_number: result.swappedPlayer.squad_number } : teammate),
      } : current);
      setSuccess(result.goldSpent);
    } catch (failure: any) {
      if (alive.current) setError(failure?.response?.data?.message || t('player_edit.save_error'));
    } finally {
      submitting.current = false;
      if (alive.current) setSaving(false);
    }
  };

  return <form className="player-edit-tab" onSubmit={save}>
    <div className="player-edit-heading">
      <h3>{t('player_edit.title')}</h3>
      <span>{t('player_edit.balance', { gold: options.gold })}</span>
    </div>
    <p className="player-edit-note">{t('player_edit.cost_note')}</p>
    {success !== null && <p className="player-edit-success" role="status">{t('player_edit.success', { gold: success })}</p>}
    {error && <p className="player-edit-error" role="alert">{error}</p>}
    <fieldset disabled={saving}>
      <div className="player-edit-grid">
        <label className="player-edit-field">
          <span>{t('player_edit.shirt')} <small>{t('player_edit.free')}</small></span>
          <select value={number} onChange={event => { setNumber(Number(event.target.value)); setSuccess(null); }}>
            {!base.squad_number && <option value={0} disabled>{t('player_edit.choose_number')}</option>}
            {Array.from({ length: 99 }, (_, index) => index + 1).map(value => {
              const owner = options.teammates.filter(teammate => teammate.id !== playerId && teammate.squad_number === value);
              const label = value === base.squad_number ? t('player_edit.current')
                : owner.length ? owner.map(teammate => teammate.name).join(', ') : t('player_edit.available');
              return <option key={value} value={value}>#{value} — {label}</option>;
            })}
          </select>
          <small>{t(youth ? 'player_edit.youth_group' : base.squad_type === 'RESERVES' ? 'player_edit.reserve_group' : 'player_edit.first_group')}</small>
        </label>
        <label className="player-edit-field">
          <span>{t('player_edit.foot')} <small>{options.costs.preferredFoot} Gold</small></span>
          <select value={foot} onChange={event => { setFoot(event.target.value as PreferredFoot); setSuccess(null); }}>
            <option value="LEFT">{t('player_modal.foot_left')}</option>
            <option value="RIGHT">{t('player_modal.foot_right')}</option>
            <option value="BOTH">{t('player_modal.foot_both')}</option>
          </select>
        </label>
        <label className="player-edit-field">
          <span>{t('player_edit.height')} <small>{options.costs.height} Gold</small></span>
          <NumberInput value={height || ''} min={1} max={999.99} step={0.01} suffix="cm" onChange={event => { setHeight(Number(event.target.value)); setSuccess(null); }} />
        </label>
        <label className="player-edit-field">
          <span>{t('player_edit.weight')} <small>{options.costs.weight} Gold</small></span>
          <NumberInput value={weight || ''} min={1} max={999.99} step={0.01} suffix="kg" onChange={event => { setWeight(Number(event.target.value)); setSuccess(null); }} />
        </label>
      </div>
      {input.squadNumber !== undefined && owners.length > 0 && <p className="player-edit-note">{t('player_edit.swap_note', {
        name: owners.map(owner => owner.name).join(', '), number: base.squad_number ?? t('player_edit.unassigned'),
      })}</p>}
      {!validPhysical && <p className="player-edit-error" role="alert">{t('player_edit.invalid_physical')}</p>}
      {cost > options.gold && <p className="player-edit-error" role="alert">{t('player_edit.insufficient_gold')}</p>}
      <div className="player-edit-actions">
        <strong>{t('player_edit.total', { gold: cost })}</strong>
        <button type="submit" className="btn btn-primary" disabled={!dirty || !validPhysical || cost > options.gold}>
          {saving ? t('player_edit.saving') : t('player_edit.save', { gold: cost })}
        </button>
      </div>
    </fieldset>
  </form>;
}
