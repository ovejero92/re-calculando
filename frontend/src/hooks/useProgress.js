// Hook que expone el ProgressContext y agrega helpers: addXp, completeLesson,
// updateStreak. Encapsula la lógica de actualización optimista (UI primero, luego
// confirmación con el backend) para que las páginas no manejen ese flujo a mano.
