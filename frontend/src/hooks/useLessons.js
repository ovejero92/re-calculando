// Hooks para obtener el catálogo de lecciones y una lección puntual desde el
// backend. Manejan el ciclo de vida del fetch (loading inicial, error, cleanup
// si el componente se desmonta antes de resolver).

import { useEffect, useState } from 'react';
import { lessonsApi } from '../services/api.js';

export function useLessons() {
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    lessonsApi
      .list()
      .then((data) => {
        if (!cancelled) setLessons(data.lessons || []);
      })
      .catch((err) => {
        if (!cancelled) setError(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { lessons, loading, error };
}

export function useLesson(id) {
  const [lesson, setLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    lessonsApi
      .get(id)
      .then((data) => {
        if (!cancelled) setLesson(data.lesson);
      })
      .catch((err) => {
        if (!cancelled) setError(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  return { lesson, loading, error };
}
