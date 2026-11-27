import { useState } from 'react';

export function PasswordField({
  id,
  label,
  value,
  onChange,
  placeholder = '',
  error = '',
  autoComplete = 'current-password',
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="form-group">
      <label htmlFor={id}>{label}</label>
      <div className="password-input-wrapper">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className={error ? 'input-error' : ''}
        />
        <button
          type="button"
          className="toggle-password-btn"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
