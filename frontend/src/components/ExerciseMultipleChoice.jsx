// Renderiza un ejercicio de opción múltiple. Es presentacional: el padre
// (LessonPlayer) decide cuándo está bloqueado y qué fue lo seleccionado.
// - locked=false: las opciones son botones clickeables; al hacer click se
//   dispara onSelect(option) y el padre evalúa si fue correcto.
// - locked=true: deshabilita todas las opciones, marca la correcta en verde y,
//   si la elegida fue distinta, marca la elegida en rojo.

export default function ExerciseMultipleChoice({
  exercise,
  selectedAnswer,
  locked,
  onSelect,
}) {
  return (
    <div className="exercise">
      <p className="exercise__question">{exercise.question}</p>
      <div className="exercise__options">
        {exercise.options.map((option) => {
          const isSelected = option === selectedAnswer;
          const isCorrect = option === exercise.correctAnswer;

          let className = 'exercise__option';
          if (locked) {
            if (isCorrect) className += ' exercise__option--correct';
            else if (isSelected) className += ' exercise__option--wrong';
            else className += ' exercise__option--muted';
          } else if (isSelected) {
            className += ' exercise__option--selected';
          }

          return (
            <button
              key={option}
              type="button"
              className={className}
              disabled={locked}
              onClick={() => !locked && onSelect(option)}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}
