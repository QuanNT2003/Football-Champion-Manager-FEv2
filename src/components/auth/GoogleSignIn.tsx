import { useEffect, useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import { useTranslation } from '../../i18n';
import { authApi } from '../../services/auth.service';
import { loadGoogleIdentity } from '../../services/googleIdentity';
import { AuthField } from './AuthField';

interface Props { onAuthSuccess: () => void; onBusyChange: (busy: boolean) => void; disabled: boolean }
const errorKeys: Record<string, string> = {
  GOOGLE_NOT_CONFIGURED: 'google.not_configured', GOOGLE_INVALID_CREDENTIAL: 'google.expired',
  GOOGLE_ACCOUNT_LINK_REQUIRED: 'google.link_required', GOOGLE_LINK_PASSWORD_INVALID: 'google.password_invalid',
  GOOGLE_ACCOUNT_CONFLICT: 'google.conflict', AUTH_ACCOUNT_INACTIVE: 'google.inactive', GOOGLE_RETRY: 'google.failed',
};

export function GoogleSignIn({ onAuthSuccess, onBusyChange, disabled }: Props) {
  const { t, language } = useTranslation();
  const container = useRef<HTMLDivElement>(null);
  const inFlight = useRef(false);
  const callbacks = useRef({ onAuthSuccess, onBusyChange });
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [link, setLink] = useState<{ credential: string; nonce: string } | null>(null);
  const [localPassword, setLocalPassword] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { callbacks.current = { onAuthSuccess, onBusyChange }; }, [onAuthSuccess, onBusyChange]);

  function restart() {
    setReady(false); setErrorKey(null); setLink(null); setLocalPassword('');
    setAttempt(value => value + 1);
  }

  async function authenticate(credential: string, nonce: string, password?: string) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true); callbacks.current.onBusyChange(true); setErrorKey(null);
    try {
      await authApi.googleLogin(credential, nonce, password);
      setLink(null); setLocalPassword('');
      callbacks.current.onAuthSuccess();
    } catch (error: unknown) {
      const code = (error as { response?: { data?: { code?: string } } })?.response?.data?.code || '';
      setErrorKey(errorKeys[code] || 'google.failed');
      if (code === 'GOOGLE_ACCOUNT_LINK_REQUIRED' || code === 'GOOGLE_LINK_PASSWORD_INVALID') setLink({ credential, nonce });
      if (code === 'GOOGLE_INVALID_CREDENTIAL') {
        setLink(null); setLocalPassword(''); setReady(false);
      }
    } finally {
      setBusy(false); callbacks.current.onBusyChange(false); inFlight.current = false;
    }
  }
  const authenticateRef = useRef(authenticate);
  useEffect(() => { authenticateRef.current = authenticate; });

  useEffect(() => {
    let active = true;
    void authApi.googleConfig().then(async config => {
      const google = await loadGoogleIdentity();
      if (!active || !container.current) return;
      google.initialize({
        client_id: config.clientId, nonce: config.nonce, auto_select: false, ux_mode: 'popup',
        callback: response => { if (active) void authenticateRef.current(response.credential, config.nonce); },
      });
      container.current.replaceChildren();
      google.renderButton(container.current, { type: 'standard', theme: 'outline', size: 'large', text: 'continue_with', width: Math.min(390, container.current.clientWidth || 300), locale: language });
      setReady(true);
    }).catch((error: unknown) => {
      if (!active) return;
      setReady(false);
      const code = (error as { response?: { data?: { code?: string } } })?.response?.data?.code || '';
      setErrorKey(errorKeys[code] || 'google.unavailable');
    });
    return () => { active = false; };
  }, [attempt, language]);

  return <div className="game-google-signin">
    <div className="game-auth-divider"><span>{t('google.or')}</span></div>
    <div ref={container} className="game-google-button" hidden={!ready || !!link} inert={disabled || busy} aria-label={t('google.continue')} />
    {!ready && !errorKey && <p role="status">{t('google.loading')}</p>}
    <p className="game-google-note">{t('google.no_password')}</p>
    {errorKey && <p className="game-auth-error" role="alert">{t(errorKey)}</p>}
    {link && <form className="grid gap-4" onSubmit={event => { event.preventDefault(); void authenticate(link.credential, link.nonce, localPassword); }}>
      <AuthField name="googleLinkPassword" icon={Lock} type="password" autoComplete="current-password" label={t('google.game_password')} value={localPassword} onChange={event => setLocalPassword(event.target.value)} />
      <button type="submit" className="game-action game-action-primary game-auth-submit" disabled={disabled || busy || !localPassword}>{t(busy ? 'auth.verifying' : 'google.link_submit')}</button>
      <button type="button" className="game-auth-demo" disabled={busy} onClick={restart}>{t('google.choose_another')}</button>
    </form>}
    {!ready && errorKey && errorKey !== 'google.not_configured' && <button type="button" className="game-auth-demo" disabled={disabled || busy} onClick={restart}>{t('google.retry')}</button>}
  </div>;
}
