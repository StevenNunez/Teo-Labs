/** Los tipos de correo a clientes, sin nada de servidor: los usan tambien las pantallas. */

export type TipoAviso =
  | 'presupuesto'
  | 'recordatorio_pago'
  | 'recordatorio_mantencion'
  | 'avance'
  | 'libre'
  | 'vencimiento';

export const TIPO_AVISO: Record<TipoAviso, string> = {
  presupuesto: 'Presupuesto',
  recordatorio_pago: 'Recordatorio de pago',
  recordatorio_mantencion: 'Mantención por vencer',
  avance: 'Avance del proyecto',
  libre: 'Mensaje',
  vencimiento: 'Aviso automático de vencimiento',
};
