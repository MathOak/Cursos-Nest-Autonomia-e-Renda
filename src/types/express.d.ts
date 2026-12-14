declare global {
  namespace Express {
    interface User {
      usuarioId: string;
      email: string;
      roles: string[];
    }
  }
}

export {};
