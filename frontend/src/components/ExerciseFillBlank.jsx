// Renderiza un ejercicio de "completar el espacio". Hay un input + un botón
// "Verificar"; también acepta Enter. Es presentacional: el padre decide cuándo
// está bloqueado y dispara onSubmit(value) en el submit. La normalización
// (trim + lowercase) la hace el LessonPlayer al comparar con correctAnswer.

import { useState } from 'react';

export default function ExerciseFillBlank({
  exercise,
  locked,
  lastAnswer,
  isCorrect,
  onSubmit,
}) {
  const [value, setValue] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    if (locked) return;
    const trimmed = value.trim();
    if (!trimmed) return;
    onSubmit(trimmed);
    setValue('');
  }

  const inputClassName = locked
    ? `exercise__input ${
        isCorrect ? 'exercise__input--correct' : 'exercise__input--wrong'
      }`
    : 'exercise__input';

  return (
    <div className="exercise">
      <p className="exercise__question">{exercise.question}</p>
      <form className="exercise__fill-form" onSubmit={handleSubmit}>
        <input
          type="text"
          className={inputClassName}
          value={locked ? lastAnswer || '' : value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Tu respuesta"
          disabled={locked}
          autoFocus
          autoComplete="off"
        />
        {!locked && (
          <button type="submit" className="exercise__submit">
            Verificar
          </button>
        )}
      </form>
      {locked && !isCorrect && (
        <p className="exercise__correct-hint">
          Respuesta correcta: <strong>{exercise.correctAnswer}</strong>
        </p>
      )}
    </div>
  );
}
