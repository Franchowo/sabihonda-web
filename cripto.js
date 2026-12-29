// La llave (un permiso de GitHub limitado al repositorio de datos) viaja cifrada con la contraseña familiar.
const te = new TextEncoder(), S = crypto.subtle;
export const b64 = b => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s) };
export const deB64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
export const VUELTAS = 1000000;
const base = c => S.importKey('raw', te.encode(c.normalize('NFC').trim()), 'PBKDF2', false, ['deriveKey', 'deriveBits']);
export const clave = async (texto, sal, vueltas) => S.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: vueltas }, await base(texto), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
export const cifrar = async (texto, contrasena) => {
  const sal = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const d = await S.encrypt({ name: 'AES-GCM', iv }, await clave(contrasena, sal, VUELTAS), te.encode(texto));
  return { v: 1, vueltas: VUELTAS, sal: b64(sal), iv: b64(iv), datos: b64(d) };
};
export const descifrar = async (l, k) => new TextDecoder().decode(await S.decrypt({ name: 'AES-GCM', iv: deB64(l.iv) }, k, deB64(l.datos)));
export const huella = async (texto, sal, vueltas = 300000) => b64(await S.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: typeof sal == 'string' ? te.encode(sal) : sal, iterations: vueltas }, await base(texto), 256));
