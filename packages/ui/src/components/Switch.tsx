import { forwardRef, type InputHTMLAttributes } from 'react';

export type SwitchProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'role'>;

/** On/off control: a native checkbox exposed as `role="switch"`. Name it with a `<label>`. */
export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch(
  { className, checked, ...rest },
  ref,
) {
  return (
    <input
      ref={ref}
      type="checkbox"
      role="switch"
      checked={checked}
      aria-checked={checked}
      className={['doku-switch', className].filter(Boolean).join(' ')}
      {...rest}
    />
  );
});
