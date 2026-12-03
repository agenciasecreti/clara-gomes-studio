import { Prisma } from '@prisma/client';

/** Valores monetários trafegam como string com 2 casas ("55.00") — docs/09-api.md */
export function dinheiro(valor: Prisma.Decimal | number | string): string {
  return new Prisma.Decimal(valor).toFixed(2);
}
