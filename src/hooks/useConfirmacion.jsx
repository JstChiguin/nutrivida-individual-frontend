import { useState } from 'react';
import { DialogoConfirmacion } from '../components/ui/DialogoConfirmacion.jsx';

export function useConfirmacion() {
  const [solicitud, setSolicitud] = useState(null);
  const dialogo = solicitud && (
    <DialogoConfirmacion {...solicitud} alCancelar={() => setSolicitud(null)} />
  );
  return [setSolicitud, dialogo];
}
