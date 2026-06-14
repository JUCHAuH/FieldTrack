// Fecha local en formato YYYY-MM-DD.
//
// No usar `date.toISOString().split('T')[0]`: toISOString() convierte a UTC,
// y Bolivia es UTC-4 — entre las 20:00 y 23:59 hora local, el equivalente UTC
// ya cae en el día siguiente, por lo que los registros de la tarde/noche
// quedarían etiquetados con la fecha de mañana.
export const localDateStr = (d = new Date()) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};
