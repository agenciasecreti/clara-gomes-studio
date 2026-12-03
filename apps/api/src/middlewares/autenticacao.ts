import type { Papel } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { erros } from '../http/erros.js';

/** Lê o JWT do header Authorization: Bearer <token> (L01). */
export function autenticar(req: Request, _res: Response, next: NextFunction): void {
  const cabecalho = req.headers.authorization;
  if (!cabecalho?.startsWith('Bearer ')) {
    next(erros.naoAutenticado());
    return;
  }
  try {
    const payload = jwt.verify(cabecalho.slice(7), env.JWT_SECRET) as jwt.JwtPayload;
    req.usuario = {
      id: String(payload.sub),
      papel: payload.papel as Papel,
      profissionalId: (payload.profissionalId as string | null) ?? null,
    };
    next();
  } catch {
    next(erros.naoAutenticado('Sessão inválida ou expirada. Faça login novamente.'));
  }
}

/** Autorização por papel — ex.: exigirPapel('ADMIN') para US05. */
export function exigirPapel(...papeis: Papel[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.usuario || !papeis.includes(req.usuario.papel)) {
      next(erros.proibido());
      return;
    }
    next();
  };
}
