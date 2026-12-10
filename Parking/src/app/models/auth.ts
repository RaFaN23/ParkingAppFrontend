
export interface PeticionLogin {
  email: string;
  password: string;
}

export interface PeticionRegistro {
  nombre: string;
  email: string;
  password: string;
}

export interface RespuestaLogin {
  token: string;
  tipo: string;
  expiraEnSegundos: number;
  nombre: string;
  rol: string;
}

export interface UsuarioSesion {
  email: string;
  nombre: string;
  rol: string;
  iniciales: string;
}
