// Rutas protegidas relacionadas al usuario autenticado: GET /me, PATCH /me
// (editar perfil), DELETE /me. Todas pasan por authMiddleware antes de delegar
// la lógica al controller correspondiente.
