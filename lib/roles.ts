export type Rol = 'admin' | 'dt' | 'jugador'

// El administrador tiene todas las capacidades del DT, además de gestionar quién es DT.
export const esRolDt = (rol?: string | null) => rol === 'dt' || rol === 'admin'
export const esRolAdmin = (rol?: string | null) => rol === 'admin'
