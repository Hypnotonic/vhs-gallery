import { ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { HealthService } from './health.service';

const service = (query: () => Promise<unknown>) =>
  new HealthService({ $queryRaw: query } as unknown as PrismaService);

describe('HealthService', () => {
  it('is ok when the database answers', async () => {
    await expect(service(() => Promise.resolve([])).check()).resolves.toEqual({
      status: 'ok',
    });
  });

  it('reports 503 when the database does not answer', async () => {
    await expect(
      service(() => Promise.reject(new Error('down'))).check(),
    ).rejects.toThrow(ServiceUnavailableException);
  });
});
