import type { ConfigService } from '@nestjs/config';
import { createServer, type Server } from 'node:net';
import type { AddressInfo } from 'node:net';
import { MailService } from './mail.service';

/** A mail server that takes everything and remembers it. */
function postOffice(received: string[]): Promise<Server> {
  const server = createServer((socket) => {
    let letter = false;
    socket.write('220 hello\r\n');
    socket.on('data', (data) => {
      for (const line of data.toString().split('\r\n').filter(Boolean)) {
        received.push(line);
        if (letter) {
          if (line === '.') {
            letter = false;
            socket.write('250 ok\r\n');
          }
        } else if (line === 'DATA') {
          letter = true;
          socket.write('354 go on\r\n');
        } else if (line.startsWith('EHLO')) {
          socket.write('250-hello\r\n250 AUTH PLAIN\r\n');
        } else if (line.startsWith('AUTH')) {
          socket.write('235 ok\r\n');
        } else {
          socket.write('250 ok\r\n');
        }
      }
    });
  });
  return new Promise((done) =>
    server.listen(0, '127.0.0.1', () => done(server)),
  );
}

describe('MailService', () => {
  const received: string[] = [];
  let server: Server;
  const mail = (extra: Record<string, string> = {}) => {
    const { port } = server.address() as AddressInfo;
    const settings: Record<string, string> = {
      SMTP_URL: `smtp://me%40example.com:secret@127.0.0.1:${port}`,
      CLIENT_URL: 'https://vhs.example.com',
      ...extra,
    };
    const get = (name: string) => settings[name];
    return new MailService({
      get,
      getOrThrow: get,
    } as unknown as ConfigService);
  };
  beforeAll(async () => (server = await postOffice(received)));
  beforeEach(() => (received.length = 0));
  afterAll(() => server.close());

  it('sends the link for a new password from the address of the login', async () => {
    await mail().sendPasswordLink('anna@example.com', 'TOKEN');
    expect(received).toContain('MAIL FROM:<me@example.com>');
    expect(received).toContain('RCPT TO:<anna@example.com>');
    expect(received).toContain('From: VHS Gallery <me@example.com>');
    expect(
      received.join('\n').replace(/=\n/g, '').replace(/=3D/g, '='),
    ).toContain('https://vhs.example.com/reset?token=TOKEN');
  });

  it('uses the address that is set', async () => {
    const service = mail({ MAIL_FROM: 'Anna <shelf@example.com>' });
    await service.send('bob@example.com', 'Hello', 'Text');
    expect(received).toContain('MAIL FROM:<shelf@example.com>');
  });
});
