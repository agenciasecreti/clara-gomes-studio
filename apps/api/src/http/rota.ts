import type { NextFunction, Request, RequestHandler, Response } from 'express';

/** Express 4 não captura rejeições de Promise: encaminha o erro para o middleware de erros. */
export function rota(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    handler(req, res, next).catch(next);
  };
}
