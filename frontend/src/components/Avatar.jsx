// Avatar minimalista: círculo con las iniciales del displayName. No carga
// imágenes, así que es 0 requests y siempre disponible. Toma hasta 2 letras
// (la primera de cada palabra). En tamaño "lg" se usa en Profile, "md" en
// listas o headers.

export default function Avatar({ name, size = 'md' }) {
  const initials = (name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || '?';

  return <div className={`avatar avatar--${size}`}>{initials}</div>;
}
