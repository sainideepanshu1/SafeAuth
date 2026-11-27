import { getEventMeta } from '../utils/formatters.js';

export function EventBadge({ event }) {
  const meta = getEventMeta(event);
  return <span className={`badge badge-${meta.variant}`}>{meta.label}</span>;
}
