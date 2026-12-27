export const IMAGENES_SERVICIOS = {
  'primera-consulta-nutricional': 'primera-consulta-nutricional',
  'control-nutricional': 'control-nutricional',
  'nutricion-deportiva': 'nutricion-deportiva',
  'enfermedades-metabolicas': 'enfermedades-metabolicas',
};

export function identificadorDeServicio(nombre) {
  return String(nombre ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function imagenDeServicio(nombre) {
  return IMAGENES_SERVICIOS[identificadorDeServicio(nombre)] ?? null;
}
