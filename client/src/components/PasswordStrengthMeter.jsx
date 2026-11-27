import { getPasswordStrength } from '../utils/passwordUtils.js';

export function PasswordStrengthMeter({ password }) {
  const strength = getPasswordStrength(password);
  const widthPercent = (strength.score / 4) * 100;

  return (
    <div className="strength-meter">
      <div className="strength-track">
        <div
          className={`strength-fill strength-${strength.level}`}
          style={{ width: `${widthPercent}%` }}
        />
      </div>
      <div className="strength-meta">
        <span className={`strength-label strength-text-${strength.level}`}>
          {strength.label}
        </span>
        <span className="strength-bytes">
          {password.length} chars ({strength.byteLength}/72 bytes)
        </span>
      </div>
    </div>
  );
}
