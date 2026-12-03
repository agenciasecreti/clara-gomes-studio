import type { Papel } from '@prisma/client';

declare global {
  namespace Express {
    interface Request {
      usuario?: {
        id: string;
        papel: Papel;
        profissionalId: string | null;
      };
    }
  }
}

export {};
