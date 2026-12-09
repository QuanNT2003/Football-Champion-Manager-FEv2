import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import './NumberInput.css';

interface NumberInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  suffix: ReactNode;
  invalid?: boolean;
}

export function NumberInput({ suffix, invalid, className, 'aria-describedby': describedBy, ...props }: NumberInputProps) {
  const suffixId = useId();

  return (
    <div className={`number-input-field${invalid ? ' is-invalid' : ''}`}>
      <input
        {...props}
        type="number"
        inputMode="numeric"
        className={['number-input-value', className].filter(Boolean).join(' ')}
        aria-invalid={invalid || undefined}
        aria-describedby={[describedBy, suffixId].filter(Boolean).join(' ')}
      />
      <span id={suffixId} className="number-input-suffix">{suffix}</span>
    </div>
  );
}
