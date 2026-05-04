// Badge de logro. Recibe { icon, title, hint, unlocked } y se renderiza
// "encendido" o "apagado" según unlocked. Sin animaciones.

export default function AchievementBadge({ icon, title, hint, unlocked }) {
  return (
    <div
      className={`achievement ${
        unlocked ? 'achievement--unlocked' : 'achievement--locked'
      }`}
      aria-label={`${title}${unlocked ? ' (desbloqueado)' : ' (bloqueado)'}`}
    >
      <div className="achievement__icon" aria-hidden="true">{icon}</div>
      <p className="achievement__title">{title}</p>
      <p className="achievement__hint">{hint}</p>
    </div>
  );
}
