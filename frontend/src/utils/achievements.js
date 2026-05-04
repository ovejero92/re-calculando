// Definición declarativa de logros. Cada uno es una función pura que mira un
// snapshot de stats { totalPoints, streak, bestStreak, lessonsCompleted } y
// decide si está desbloqueado. Esto deja la regla y la copia en un solo lugar
// y permite agregar más sin tocar el componente.

const ACHIEVEMENTS = [
  {
    id: 'first-lesson',
    icon: '🌱',
    title: 'Primer paso',
    hint: 'Completá tu primera lección',
    isUnlocked: ({ lessonsCompleted }) => lessonsCompleted >= 1,
  },
  {
    id: 'three-lessons',
    icon: '📘',
    title: 'Curioso',
    hint: 'Completá 3 lecciones',
    isUnlocked: ({ lessonsCompleted }) => lessonsCompleted >= 3,
  },
  {
    id: 'hundred-points',
    icon: '💯',
    title: '100 puntos',
    hint: 'Sumá 100 XP en total',
    isUnlocked: ({ totalPoints }) => totalPoints >= 100,
  },
  {
    id: 'five-hundred-points',
    icon: '🌟',
    title: '500 puntos',
    hint: 'Sumá 500 XP en total',
    isUnlocked: ({ totalPoints }) => totalPoints >= 500,
  },
  {
    id: 'streak-7',
    icon: '🔥',
    title: '7 días seguidos',
    hint: 'Practicá una semana',
    isUnlocked: ({ bestStreak }) => bestStreak >= 7,
  },
  {
    id: 'streak-30',
    icon: '🏆',
    title: '30 días seguidos',
    hint: 'Un mes de constancia',
    isUnlocked: ({ bestStreak }) => bestStreak >= 30,
  },
];

export function computeAchievements(stats) {
  const safe = {
    totalPoints: stats?.totalPoints ?? 0,
    streak: stats?.streak ?? 0,
    bestStreak: stats?.bestStreak ?? stats?.streak ?? 0,
    lessonsCompleted: stats?.lessonsCompleted ?? 0,
  };
  return ACHIEVEMENTS.map((a) => ({
    id: a.id,
    icon: a.icon,
    title: a.title,
    hint: a.hint,
    unlocked: a.isUnlocked(safe),
  }));
}
