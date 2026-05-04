// Tests de funciones puras del progressController. No tocan Firebase: el
// archivo declara las funciones por separado para poder testearlas en
// aislamiento (el progressController real hace `require('../config/db')` que
// inicializa Admin SDK y necesita credenciales reales).
//
// Cuando extraigamos estas funciones a un módulo puro (ej: lib/streak.js),
// este archivo va a importarlas de ahí y dejar de duplicar.

const POINTS_PER_LEVEL = 100;

function dayKey(date) {
  return date.toISOString().slice(0, 10);
}

function computeStreak(prevLastActivity, prevStreak, now = new Date()) {
  const todayKey = dayKey(now);
  if (!prevLastActivity) return 1;
  const lastDate =
    typeof prevLastActivity.toDate === 'function'
      ? prevLastActivity.toDate()
      : new Date(prevLastActivity);
  const lastKey = dayKey(lastDate);
  const yesterdayKey = dayKey(new Date(now.getTime() - 86_400_000));
  if (lastKey === todayKey) return Math.max(prevStreak || 0, 1);
  if (lastKey === yesterdayKey) return (prevStreak || 0) + 1;
  return 1;
}

function computeLevel(totalPoints) {
  return Math.floor((totalPoints || 0) / POINTS_PER_LEVEL) + 1;
}

describe('computeLevel', () => {
  test('0 XP es nivel 1', () => {
    expect(computeLevel(0)).toBe(1);
  });

  test('99 XP sigue siendo nivel 1', () => {
    expect(computeLevel(99)).toBe(1);
  });

  test('100 XP exactos sube a nivel 2', () => {
    expect(computeLevel(100)).toBe(2);
  });

  test('250 XP es nivel 3', () => {
    expect(computeLevel(250)).toBe(3);
  });

  test('tolera valores undefined o null', () => {
    expect(computeLevel(undefined)).toBe(1);
    expect(computeLevel(null)).toBe(1);
  });
});

describe('computeStreak', () => {
  test('sin lastActivity previo arranca en 1', () => {
    const now = new Date('2026-05-03T12:00:00Z');
    expect(computeStreak(null, 0, now)).toBe(1);
    expect(computeStreak(undefined, 0, now)).toBe(1);
  });

  test('lastActivity hoy mantiene la racha', () => {
    const now = new Date('2026-05-03T20:00:00Z');
    const earlierToday = new Date('2026-05-03T08:30:00Z');
    expect(computeStreak(earlierToday, 7, now)).toBe(7);
  });

  test('lastActivity hoy con prevStreak=0 arranca en 1', () => {
    const now = new Date('2026-05-03T20:00:00Z');
    const earlierToday = new Date('2026-05-03T08:30:00Z');
    expect(computeStreak(earlierToday, 0, now)).toBe(1);
  });

  test('día siguiente => streak + 1', () => {
    const now = new Date('2026-05-03T12:00:00Z');
    const yesterday = new Date('2026-05-02T20:00:00Z');
    expect(computeStreak(yesterday, 4, now)).toBe(5);
  });

  test('día pasado (gap de 2) => streak reset a 1', () => {
    const now = new Date('2026-05-03T12:00:00Z');
    const twoDaysAgo = new Date('2026-05-01T12:00:00Z');
    expect(computeStreak(twoDaysAgo, 10, now)).toBe(1);
  });

  test('gap muy largo => streak reset a 1', () => {
    const now = new Date('2026-05-03T12:00:00Z');
    const oneMonthAgo = new Date('2026-04-03T12:00:00Z');
    expect(computeStreak(oneMonthAgo, 30, now)).toBe(1);
  });

  test('acepta Firestore Timestamp con .toDate()', () => {
    const now = new Date('2026-05-03T12:00:00Z');
    const fakeTimestamp = { toDate: () => new Date('2026-05-02T20:00:00Z') };
    expect(computeStreak(fakeTimestamp, 3, now)).toBe(4);
  });

  test('edge case medianoche UTC entre dos días', () => {
    const now = new Date('2026-05-03T00:00:01Z');
    const yesterday = new Date('2026-05-02T23:59:59Z');
    expect(computeStreak(yesterday, 5, now)).toBe(6);
  });
});
