export default function ImagenBlog({ nombre, alt = '', sizes, prioridad = false, className }) {
  const base = `/img/blog/${nombre}`;
  return (
    <img
      className={className}
      src={`${base}-800.webp`}
      srcSet={`${base}-480.webp 480w, ${base}-800.webp 800w, ${base}-1200.webp 1200w`}
      sizes={sizes}
      alt={alt}
      width="1672"
      height="941"
      loading={prioridad ? 'eager' : 'lazy'}
      decoding="async"
      draggable="false"
    />
  );
}
