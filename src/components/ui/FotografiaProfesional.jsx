import { useState } from 'react';
import '../../estilos/nutricionistas.css';

export default function FotografiaProfesional({ profesional, decorativa = false }) {
  const [sinWebp, setSinWebp] = useState(false);

  if (!profesional.fotoUrl) {
    return (
      <span className="perfil-foto">
        <span aria-hidden="true" className="perfil-foto-inicial">
          {profesional.nombreCompleto?.charAt(0) ?? '?'}
        </span>
      </span>
    );
  }

  const imagen = /^https?:\/\//.test(profesional.fotoUrl)
    ? profesional.fotoUrl
    : `/${profesional.fotoUrl.replace(/^\/+/, '')}`;
  const variante = !sinWebp && /^\/.+\.png$/i.test(imagen) ? imagen.replace(/\.png$/i, '.webp') : null;

  return (
    <span className="perfil-foto">
      <picture>
        {variante && <source srcSet={variante} type="image/webp" />}
        <img
          src={imagen}
          alt={decorativa ? '' : `Nutricionista ${profesional.nombreCompleto}`}
          width="640"
          height="640"
          loading="lazy"
          decoding="async"
          onError={variante ? () => setSinWebp(true) : undefined}
        />
      </picture>
    </span>
  );
}
