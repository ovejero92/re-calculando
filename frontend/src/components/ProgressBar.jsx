// Barra de progreso visual con etiqueta opcional. value/max definen el llenado;
// label se muestra arriba a la izquierda y el contador X/M arriba a la derecha
// (ocultable con showCounter=false).

export default function ProgressBar({ value, max, label, showCounter = true }) {
  const safeMax = Math.max(1, max || 0);
  const safeValue = Math.min(safeMax, Math.max(0, value || 0));
  const pct = Math.round((safeValue / safeMax) * 100);

  return (
    <div className="progress-bar">
      {(label || showCounter) && (
        <div className="progress-bar__header">
          <span className="progress-bar__label">{label}</span>
          {showCounter && (
            <span className="progress-bar__counter">
              {safeValue} / {safeMax}
            </span>
          )}
        </div>
      )}
      <div className="progress-bar__track">
        <div className="progress-bar__fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
