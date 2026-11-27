export function getUtf8ByteLength(value) {
  return new TextEncoder().encode(value).length;
}

export function validatePasswordPolicy(password) {
  if (!password) {
    return 'Password is required.';
  }
  if (password.length < 12) {
    return 'Password must be at least 12 characters long.';
  }
  if (getUtf8ByteLength(password) > 72) {
    return 'Password must not exceed 72 bytes.';
  }
  return '';
}

export function getPasswordStrength(password) {
  if (!password) {
    return {
      score: 0,
      label: 'Enter a password',
      level: 'empty',
      byteLength: 0,
    };
  }

  const byteLength = getUtf8ByteLength(password);

  if (byteLength > 72) {
    return {
      score: 1,
      label: 'Too long (max 72 bytes)',
      level: 'weak',
      byteLength,
    };
  }

  if (password.length < 12) {
    return {
      score: 1,
      label: 'Too short (min 12 characters)',
      level: 'weak',
      byteLength,
    };
  }

  let points = 1;
  if (password.length >= 16) points += 1;
  if (password.length >= 20) points += 1;

  let variety = 0;
  if (/[a-z]/.test(password)) variety += 1;
  if (/[A-Z]/.test(password)) variety += 1;
  if (/[0-9]/.test(password)) variety += 1;
  if (/[^a-zA-Z0-9]/.test(password)) variety += 1;

  if (variety >= 3) points += 1;

  if (points <= 1) {
    return { score: 2, label: 'Fair', level: 'fair', byteLength };
  }
  if (points === 2) {
    return { score: 3, label: 'Good', level: 'good', byteLength };
  }
  return { score: 4, label: 'Strong', level: 'strong', byteLength };
}
