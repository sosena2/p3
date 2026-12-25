const STATUS_CONFIG = {
  approved: { label: 'Approved', modifier: 'approved' },
  published: { label: 'Approved', modifier: 'approved' },
  pending: { label: 'Pending', modifier: 'pending' },
  rejected: { label: 'Rejected', modifier: 'rejected' },
};

/**
 * Displays a standardized listing or business moderation badge (Approved / Pending / Rejected).
 */
export function StatusBadge({ status = 'pending', size = 'sm', className = '' }) {
  const key = String(status || 'pending').toLowerCase();
  const config = STATUS_CONFIG[key] || {
    label: status ? String(status) : 'Pending',
    modifier: 'pending',
  };

  const classes = [
    'status-badge',
    `status-badge--${config.modifier}`,
    size === 'md' ? 'status-badge--md' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return <span className={classes}>{config.label}</span>;
}

export default StatusBadge;
