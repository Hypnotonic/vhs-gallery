import { Harness } from './harness';

describe('Accounts', () => {
  const h = new Harness();
  beforeAll(() => h.start());
  afterAll(() => h.stop());

  it('registers, remembers and logs out', async () => {
    const anna = await h.member();
    const { body } = await anna.get('/account').expect(200);
    expect(body).toMatchObject({
      name: 'Anna',
      email: 'anna@example.com',
      look: 'Original',
      used: 0,
    });
    expect(JSON.stringify(body)).not.toContain('scrypt');
    await anna.post('/auth/logout').expect(204);
    await anna.get('/account').expect(401);
  });

  it('keeps the session out of reach of scripts', async () => {
    const { headers } = await h
      .guest()
      .post('/auth/login')
      .send({ email: 'ANNA@example.com ', password: 'rewind me' })
      .expect(204);
    expect(String(headers['set-cookie'])).toMatch(/HttpOnly.*SameSite=Lax/);
  });

  it('explains what is wrong', async () => {
    const guest = h.guest();
    const data = { name: 'A', email: 'anna@example.com', password: '12345678' };
    await guest.post('/auth/register').send(data).expect(409);
    await guest
      .post('/auth/register')
      .send({ ...data, email: 'x', password: '123' })
      .expect(400);
    await guest
      .post('/auth/register')
      .send({ ...data, email: 'b@example.com', isAdmin: true })
      .expect(400);
    await guest
      .post('/auth/login')
      .send({ email: 'nobody@example.com', password: 'rewind me' })
      .expect(401);
  });

  it('stops guessing', async () => {
    const guest = h.guest();
    const data = { email: 'guess@example.com', password: 'nope' };
    for (let i = 0; i < 10; i++) {
      await guest.post('/auth/login').send(data).expect(401);
    }
    await guest.post('/auth/login').send(data).expect(429);
  });

  it('gives a new password by a link that works once', async () => {
    const bob = await h.member('Bob');
    const guest = h.guest();
    await guest
      .post('/auth/forgot')
      .send({ email: 'nobody@example.com' })
      .expect(204);
    expect(h.letters).toHaveLength(0);
    await guest
      .post('/auth/forgot')
      .send({ email: 'bob@example.com' })
      .expect(204);
    const { token } = h.letters[0];

    await guest
      .post('/auth/reset')
      .send({ token: 'wrong', password: 'new password' })
      .expect(400);
    await guest
      .post('/auth/reset')
      .send({ token, password: 'new password' })
      .expect(204);
    await guest
      .post('/auth/reset')
      .send({ token, password: 'new password' })
      .expect(400);
    await bob.get('/account').expect(401);
    await guest
      .post('/auth/login')
      .send({ email: 'bob@example.com', password: 'new password' })
      .expect(204);
  });

  it('changes the label and the password', async () => {
    const mila = await h.member('Mila');
    await mila
      .patch('/account')
      .send({ name: ' Mila K ', look: 'WornTape' })
      .expect(200)
      .expect(({ body }) =>
        expect(body).toMatchObject({ name: 'Mila K', look: 'WornTape' }),
      );
    await mila.patch('/account').send({ name: ' ' }).expect(400);
    await mila
      .patch('/account')
      .send({ email: 'anna@example.com' })
      .expect(409);

    const other = h.guest();
    await other
      .post('/auth/login')
      .send({ email: 'mila@example.com', password: 'rewind me' })
      .expect(204);
    await mila
      .post('/account/password')
      .send({ current: 'wrong', password: 'new password' })
      .expect(403);
    await mila
      .post('/account/password')
      .send({ current: 'rewind me', password: 'new password' })
      .expect(204);
    await mila.get('/account').expect(200);
    await other.get('/account').expect(401);
  });

  it('tells whether the visitor is logged in without an error', async () => {
    await h
      .guest()
      .get('/auth/session')
      .expect(200)
      .expect({ loggedIn: false, isAdmin: false });
    const kate = await h.member('Kate');
    await kate
      .get('/auth/session')
      .expect(200)
      .expect({ loggedIn: true, isAdmin: false });
    await kate.post('/auth/logout').expect(204);
    await kate
      .get('/auth/session')
      .expect(200)
      .expect({ loggedIn: false, isAdmin: false });
  });

  it('asks everybody else to log in', async () => {
    for (const path of ['/account', '/tapes']) {
      await h.guest().get(path).expect(401);
    }
  });
});
