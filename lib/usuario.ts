const DOMINIO = 'depor.local'

// "Pato C" -> "pato.c". Sin tildes, sin espacios, solo letras, números, punto y guion.
export const normalizarUsuario = (usuario: string) =>
  usuario
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, '.')
    .replace(/[^a-z0-9._-]/g, '')

// Supabase Auth exige un email: lo armamos a partir del usuario (nunca se envían correos).
// Si alguien escribe un email real (cuentas anteriores), se respeta tal cual.
export const usuarioAEmail = (entrada: string) =>
  entrada.includes('@') ? entrada.trim().toLowerCase() : `${normalizarUsuario(entrada)}@${DOMINIO}`
