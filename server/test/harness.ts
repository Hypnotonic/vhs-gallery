import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { MailService } from '../src/modules/mail/mail.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { setup } from '../src/setup';

export type Agent = ReturnType<typeof request.agent>;

/** The real application with an empty test database and a temporary folder. */
export class Harness {
  app!: INestApplication<App>;
  prisma!: PrismaService;
  storage!: string;
  /** Tokens from the emails that would have been sent. */
  readonly letters: { email: string; token: string }[] = [];
  /** Emails written by an administrator; `mailDown` makes them fail. */
  readonly posted: { to: string; subject: string; text: string }[] = [];
  mailDown = false;

  async start(env: Record<string, string> = {}) {
    if (!process.env.DATABASE_URL?.endsWith('_test')) {
      throw new Error('Tests delete everything: only a *_test database');
    }
    this.storage = mkdtempSync(join(tmpdir(), 'vhs-'));
    Object.assign(process.env, { STORAGE_DIR: this.storage, ...env });
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MailService)
      .useValue({
        sendPasswordLink: (email: string, token: string) => {
          this.letters.push({ email, token });
          return Promise.resolve();
        },
        ready: true,
        send: (to: string, subject: string, text: string) => {
          if (this.mailDown) return Promise.reject(new Error('down'));
          this.posted.push({ to, subject, text });
          return Promise.resolve();
        },
      })
      .compile();
    this.app = module.createNestApplication();
    setup(this.app);
    await this.app.init();
    this.prisma = this.app.get(PrismaService);
    await this.prisma.user.deleteMany();
  }

  async stop() {
    await this.app.close();
    rmSync(this.storage, { recursive: true, force: true });
  }

  guest(): Agent {
    return request.agent(this.app.getHttpServer());
  }

  async member(name = 'Anna', keeper = 'Server'): Promise<Agent> {
    const agent = this.guest();
    await agent
      .post('/auth/register')
      .send({ name, email: `${name}@example.com`, password: 'rewind me' })
      .expect(204);
    await agent.post('/account/keeper').send({ keeper }).expect(200);
    return agent;
  }

  async tape(agent: Agent, name = 'Summer, sea', date = '1994-08-14') {
    const { body } = await agent
      .post('/tapes')
      .send({
        name,
        genre: 'Family',
        date,
        color: '#F0954D',
        sleeve: 'Cassette',
      })
      .expect(201);
    return (body as { id: string }).id;
  }

  async photo(agent: Agent, tape: string): Promise<string> {
    const { body } = await agent
      .post(`/tapes/${tape}/photos`)
      .field('look', 'Original')
      .field('wear', 50)
      .attach('original', await picture(), 'a.jpg')
      .expect(201);
    return (body as { id: string }).id;
  }
}

export const picture = (width = 60, height = 40, format = 'jpeg' as const) =>
  sharp({ create: { width, height, channels: 3, background: '#c63' } })
    .toFormat(format)
    .toBuffer();
