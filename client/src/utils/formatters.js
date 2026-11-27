export const EVENT_OPTIONS = [
  { value: 'LOGIN_SUCCESS', label: 'Successful Login', variant: 'success' },
  { value: 'LOGIN_FAILED', label: 'Failed Login', variant: 'danger' },
  { value: 'LOGOUT', label: 'Logout', variant: 'info' },
  { value: 'PASSWORD_CHANGED', label: 'Password Changed', variant: 'warning' },
  { value: 'EMAIL_VERIFIED', label: 'Email Verified', variant: 'success' },
  { value: 'EMAIL_VERIFICATION_FAILED', label: 'Verification Failed', variant: 'danger' },
  { value: 'ACCOUNT_ACTIVATED', label: 'Account Activated', variant: 'success' },
  { value: 'ACCOUNT_DEACTIVATED', label: 'Account Deactivated', variant: 'danger' },
];

const EVENT_MAP = Object.fromEntries(EVENT_OPTIONS.map((item) => [item.value, item]));

export function getEventMeta(eventType) {
  return EVENT_MAP[eventType] || {
    value: eventType,
    label: eventType,
    variant: 'info',
  };
}

export function formatDateTime(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDate(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
