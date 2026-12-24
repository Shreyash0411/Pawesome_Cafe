export default function DietaryBadge({ type }) {
  if (!type || type === 'none') return null;

  const config = {
    egg: { label: 'Contains Egg', color: '#d49a1a' },
    'non-veg': { label: 'Non-Vegetarian', color: '#c62828' },
    veg: { label: 'Vegetarian', color: '#2e7d32' },
  }[type];

  if (!config) return null;

  return (
    <span
      className="dietary-badge"
      title={config.label}
      aria-label={config.label}
      style={{ borderColor: config.color }}
    >
      <span className="dietary-dot" style={{ backgroundColor: config.color }} />
    </span>
  );
}
