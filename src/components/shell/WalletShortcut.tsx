import { Coins, Plus, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '../../i18n';
import { formatCurrency } from '../../utils/formatters';
import './WalletShortcut.css';

export function WalletShortcut({ cash, gold }: { cash?: number | null; gold?: number | null }) {
  const { t, language } = useTranslation();
  return <div className="game-wallet-cluster">
    <Link to="/finances" className="game-wallet" title={t('navbar.income_tooltip')} aria-label={t('nav.dock.finances')}>
      <span><Wallet size={15} />{cash == null ? '—' : formatCurrency(cash)}</span>
      <span><Coins size={15} />{gold == null ? '—' : Number(gold).toLocaleString(language)}</span>
    </Link>
    <Link to="/wallet" className="game-wallet-add" aria-label={t('wallet.open')} title={t('wallet.open')}><Plus size={18} /></Link>
  </div>;
}
