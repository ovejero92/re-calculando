// Motor de ejecución de una lección. Recibe `lesson` (con su array de
// exercises) y dos callbacks:
//   - onComplete({ score, accuracyPct, wrongAnswers, totalExercises }): se
//     dispara UNA VEZ cuando el usuario responde correctamente todos los
//     ejercicios. Pensado para que el padre persista el progreso vía API.
//   - onExit(): se dispara cuando el usuario presiona "Volver" en la pantalla
//     final. Lo decide el padre (típicamente navega al dashboard).
//
// Lógica del motor:
//   - Es lineal: avanza al siguiente ejercicio recién cuando el actual está
//     respondido correctamente. Una respuesta incorrecta deja al usuario en el
//     mismo ejercicio para reintentarlo (Continuar = "probar de nuevo").
//   - Cada respuesta incrementa attempts[exerciseId].
//   - Puntos al acertar:
//       1° intento → 100% de exercise.points
//       2° intento → 50%
//       3°+ intento → 10%
//   - "wrongAnswers" final = lista de exerciseIds donde attempts > 1.
//   - "% de aciertos" final = ejercicios con attempts === 1 / total.

import { useEffect, useMemo, useState } from 'react';
import ExerciseMultipleChoice from './ExerciseMultipleChoice.jsx';
import ExerciseFillBlank from './ExerciseFillBlank.jsx';
import ProgressBar from './ProgressBar.jsx';

const POINTS_PCT_BY_ATTEMPT = [1, 0.5, 0.1];

function pointsPctForAttempt(attempt) {
  return POINTS_PCT_BY_ATTEMPT[Math.min(attempt - 1, POINTS_PCT_BY_ATTEMPT.length - 1)];
}

function normalize(value) {
  return String(value).trim().toLowerCase();
}

function checkAnswer(exercise, answer) {
  if (exercise.type === 'multiple_choice') {
    return answer === exercise.correctAnswer;
  }
  return normalize(answer) === normalize(exercise.correctAnswer);
}

function motivationalMessage(accuracyPct) {
  if (accuracyPct === 100) return '¡Perfecto! No fallaste ni una.';
  if (accuracyPct >= 80) return '¡Excelente! Te equivocaste poquito.';
  if (accuracyPct >= 50) return '¡Bien hecho! Vas tomando ritmo.';
  return '¡Seguí practicando! Cada error te enseña algo.';
}

export default function LessonPlayer({ lesson, onComplete, onExit, submission }) {
  const exercises = lesson.exercises || [];
  const totalExercises = exercises.length;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [phase, setPhase] = useState('answering');
  const [attempts, setAttempts] = useState({});
  const [pointsByExercise, setPointsByExercise] = useState({});
  const [lastAnswer, setLastAnswer] = useState(null);
  const [lastWasCorrect, setLastWasCorrect] = useState(null);

  const currentExercise = exercises[currentIndex];

  const masteredCount = Object.keys(pointsByExercise).length;

  const finalScore = useMemo(
    () =>
      Object.values(pointsByExercise).reduce((acc, p) => acc + p, 0),
    [pointsByExercise]
  );

  const wrongAnswers = useMemo(
    () =>
      Object.entries(attempts)
        .filter(([, n]) => n > 1)
        .map(([id]) => id),
    [attempts]
  );

  const accuracyPct = useMemo(() => {
    if (totalExercises === 0) return 0;
    const firstTryRight = Object.entries(attempts).filter(
      ([, n]) => n === 1
    ).length;
    return Math.round((firstTryRight / totalExercises) * 100);
  }, [attempts, totalExercises]);

  useEffect(() => {
    if (phase === 'finished' && typeof onComplete === 'function') {
      onComplete({
        score: Math.round(finalScore),
        accuracyPct,
        wrongAnswers,
        totalExercises,
      });
    }
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleAnswer(answer) {
    if (phase !== 'answering' || !currentExercise) return;

    const id = currentExercise.id;
    const newAttempts = (attempts[id] || 0) + 1;
    const isCorrect = checkAnswer(currentExercise, answer);

    setAttempts((a) => ({ ...a, [id]: newAttempts }));
    setLastAnswer(answer);
    setLastWasCorrect(isCorrect);

    if (isCorrect) {
      const pct = pointsPctForAttempt(newAttempts);
      const earned = (currentExercise.points || 0) * pct;
      setPointsByExercise((p) => ({ ...p, [id]: earned }));
    }

    setPhase('feedback');
  }

  function handleContinue() {
    if (!lastWasCorrect) {
      setLastAnswer(null);
      setLastWasCorrect(null);
      setPhase('answering');
      return;
    }

    if (currentIndex < totalExercises - 1) {
      setCurrentIndex((i) => i + 1);
      setLastAnswer(null);
      setLastWasCorrect(null);
      setPhase('answering');
    } else {
      setPhase('finished');
    }
  }

  if (totalExercises === 0) {
    return (
      <div className="card">
        <h2>Esta lección no tiene ejercicios todavía.</h2>
        <button type="button" onClick={onExit}>Volver</button>
      </div>
    );
  }

  if (phase === 'finished') {
    return (
      <div className="card lesson-results">
        <h1>¡Lección completada!</h1>
        <p className="muted">{motivationalMessage(accuracyPct)}</p>

        <div className="lesson-results__stats">
          <div className="lesson-results__stat">
            <span className="lesson-results__stat-value">
              +{Math.round(finalScore)}
            </span>
            <span className="lesson-results__stat-label">XP</span>
          </div>
          <div className="lesson-results__stat">
            <span className="lesson-results__stat-value">{accuracyPct}%</span>
            <span className="lesson-results__stat-label">aciertos</span>
          </div>
          <div className="lesson-results__stat">
            <span className="lesson-results__stat-value">
              {totalExercises - wrongAnswers.length}/{totalExercises}
            </span>
            <span className="lesson-results__stat-label">al primer intento</span>
          </div>
        </div>

        {submission?.status === 'submitting' && (
          <p className="muted">Guardando progreso…</p>
        )}
        {submission?.status === 'success' && submission.data && (
          <p className="lesson-results__streak">
            🔥 Racha: {submission.data.streak} día
            {submission.data.streak === 1 ? '' : 's'}
            {submission.data.leveledUp ? ` · Subiste a nivel ${submission.data.level}!` : ''}
          </p>
        )}
        {submission?.status === 'error' && (
          <div className="error">
            No pudimos guardar tu progreso. Probá volver al dashboard y reabrir la lección.
          </div>
        )}

        <button type="button" onClick={onExit}>
          Volver al dashboard
        </button>
      </div>
    );
  }

  const isLocked = phase === 'feedback';
  const showExplanation = phase === 'feedback';

  return (
    <div className="card lesson-player">
      <ProgressBar
        value={masteredCount}
        max={totalExercises}
        label={`Ejercicio ${Math.min(masteredCount + 1, totalExercises)} de ${totalExercises}`}
        showCounter={false}
      />

      <h2 className="lesson-player__title">{lesson.title}</h2>

      {currentExercise.type === 'multiple_choice' ? (
        <ExerciseMultipleChoice
          exercise={currentExercise}
          selectedAnswer={lastAnswer}
          locked={isLocked}
          onSelect={handleAnswer}
        />
      ) : (
        <ExerciseFillBlank
          exercise={currentExercise}
          locked={isLocked}
          lastAnswer={lastAnswer}
          isCorrect={lastWasCorrect}
          onSubmit={handleAnswer}
        />
      )}

      {showExplanation && (
        <div
          className={`feedback ${
            lastWasCorrect ? 'feedback--correct' : 'feedback--wrong'
          }`}
        >
          <strong>
            {lastWasCorrect ? '¡Correcto!' : 'No es correcta.'}
          </strong>
          <p>{currentExercise.explanation}</p>
        </div>
      )}

      {showExplanation && (
        <button type="button" onClick={handleContinue}>
          {lastWasCorrect ? 'Continuar' : 'Probar de nuevo'}
        </button>
      )}
    </div>
  );
}
