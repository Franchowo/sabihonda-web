// El día de juego va de 7:00 a 7:00: lo que se juega de madrugada cuenta para el día anterior.
export const CAMBIO = 7;
const f2 = n => String(n).padStart(2, '0');
export const clave = d => d.getFullYear() + '-' + f2(d.getMonth() + 1) + '-' + f2(d.getDate());
// Se mira la hora del reloj, no horas transcurridas, para que el cambio de verano e invierno no lo mueva.
export const jornada = (d = new Date()) => clave(new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getHours() < CAMBIO ? 1 : 0), 12));
export const proxima = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + (d.getHours() < CAMBIO ? 0 : 1), CAMBIO);
