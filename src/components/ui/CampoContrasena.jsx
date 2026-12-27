import { useState } from 'react';
import { Campo, CLASE_CONTROL } from './Campo.jsx';

export function CampoContrasena({ etiqueta, id, error, ayuda, obligatorio, nombreAccesible = 'contraseña', ...propiedades }) {
  const [visible, setVisible] = useState(false);
  const descripcion = [ayuda ? `ayuda-${id}` : null, `error-${id}`].filter(Boolean).join(' ');

  return (
    <Campo etiqueta={etiqueta} id={id} error={error} ayuda={ayuda} obligatorio={obligatorio}>
      <div className="campo-contrasena">
        <input
          id={id}
          name={id}
          type={visible ? 'text' : 'password'}
          aria-describedby={descripcion}
          aria-invalid={error ? true : undefined}
          className={CLASE_CONTROL}
          {...propiedades}
        />
        <button
          type="button"
          className="campo-contrasena-boton"
          aria-pressed={visible}
          aria-label={`${visible ? 'Ocultar' : 'Mostrar'} ${nombreAccesible}`}
          onClick={() => setVisible((valor) => !valor)}
        >
          {visible ? 'Ocultar' : 'Mostrar'}
        </button>
      </div>
    </Campo>
  );
}
