/** Datos para transferir que salen en el PDF y en la vista del presupuesto. */
export const CAMPOS_BANCO = ['banco', 'tipo', 'numero', 'titular', 'rut', 'correo'] as const;
export type DatosBanco = Record<(typeof CAMPOS_BANCO)[number], string>;

/** Una linea por dato, tal como los lee el cliente. */
export const lineasDeBanco = (d: DatosBanco): string[] => [
  d.banco,
  `${d.tipo} N° ${d.numero}`,
  d.titular,
  `RUT ${d.rut}`,
  d.correo,
];
