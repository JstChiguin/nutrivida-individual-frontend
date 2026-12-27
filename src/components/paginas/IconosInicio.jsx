function IconoImagen({ nombre }) {
  return (
    <img
      src={`/img/iconos/${nombre}-256.webp`}
      srcSet={`/img/iconos/${nombre}-256.webp 256w, /img/iconos/${nombre}-400.webp 400w`}
      sizes="(max-width: 575px) 112px, 136px"
      alt=""
      width="256"
      height="256"
      loading="lazy"
      decoding="async"
      draggable="false"
    />
  );
}

export function IconoServicios() {
  return <IconoImagen nombre="servicios-lista-saludable" />;
}

export function IconoEquipo() {
  return <IconoImagen nombre="nutricionistas-profesional" />;
}

export function IconoContacto() {
  return <IconoImagen nombre="contacto-nutricional" />;
}

export function IconoConocerServicios() {
  return <IconoImagen nombre="conocer-servicios-libro" />;
}

export function IconoSeleccionarNutricionista() {
  return <IconoImagen nombre="seleccionar-nutricionista-perfil" />;
}

export function IconoReserva() {
  return <IconoImagen nombre="reservar-atencion-calendario" />;
}

export function IconoSeguimiento() {
  return <IconoImagen nombre="seguimiento-nutricional" />;
}
