import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { MembersDto } from '../src/modules/admin/admin.dto';
import { Harness, picture, type Agent } from './harness';

const GB = 1024 ** 3;

describe('Administration', () => {
  const h = new Harness();
  let boss: Agent;
  beforeAll(async () => {
    await h.start({ STORAGE_LIMIT_GB: '2' });
    boss = await h.member('Boss');
    await h.prisma.user.update({
      where: { email: 'boss@example.com' },
      data: { isAdmin: true },
    });
  });
  afterAll(() => h.stop());

  const members = async () =>
    (await boss.get('/admin/members').expect(200)).body as MembersDto;
  const find = async (name: string) => {
    const found = (await members()).members.find((x) => x.name === name);
    if (!found) throw new Error(`No ${name}`);
    return found;
  };
  const login = (name: string) =>
    h
      .guest()
      .post('/auth/login')
      .send({ email: `${name}@example.com`, password: 'rewind me' });

  it('is closed to everybody else', async () => {
    const eve = await h.member('Eve');
    const { id } = await find('Eve');
    for (const [agent, status] of [
      [eve, 403],
      [h.guest(), 401],
    ] as const) {
      const path = `/admin/members/${id}`;
      await agent.get('/admin/members').expect(status);
      await agent.patch(path).send({ limitGb: 99 }).expect(status);
      await agent
        .post(`${path}/letter`)
        .send({ subject: 'a', text: 'b' })
        .expect(status);
      await agent.delete(path).expect(status);
    }
    await eve.patch('/account').send({ isAdmin: true }).expect(400);
    await eve.get('/auth/session').expect({ loggedIn: true, isAdmin: false });
    await boss.get('/auth/session').expect({ loggedIn: true, isAdmin: true });
  });

  it('shows who takes how much, without secrets', async () => {
    const anna = await h.member('Anna');
    const tape = await h.tape(anna);
    await h.photo(anna, tape);
    const gone = await h.photo(anna, tape);
    await anna.delete(`/photos/${gone}`).expect(204);
    await h.tape(anna, 'Empty');
    const { body } = await anna.get('/account').expect(200);
    const { used } = body as { used: number };
    expect(used).toBeGreaterThan(0);
    expect(await find('Anna')).toMatchObject({
      email: 'anna@example.com',
      tapes: 2,
      photos: 1,
      songs: 0,
      used,
      limit: 2 * GB,
      blocked: false,
    });
    const all = await members();
    expect(all.free).toBeGreaterThan(0);
    expect(JSON.stringify(all)).not.toMatch(/scrypt|passwordHash/);
  });

  it('gives more space, and takes it back', async () => {
    const mila = await h.member('Mila');
    const { id } = await find('Mila');
    const path = `/admin/members/${id}`;
    await boss.patch(path).send({ limitGb: 50 }).expect(204);
    const { body } = await mila.get('/account').expect(200);
    expect(body).toMatchObject({ limit: 50 * GB });
    for (const limitGb of [0, -1, 1.5, 'x', 100_001]) {
      await boss.patch(path).send({ limitGb }).expect(400);
    }

    // The new limit counts for uploads too
    const tape = await h.tape(mila);
    const photo = await h.photo(mila, tape);
    await h.prisma.photo.update({
      where: { id: photo },
      data: { size: 1.5 * GB },
    });
    await h.photo(mila, tape);
    await boss.patch(path).send({ limitGb: 1 }).expect(204);
    await mila
      .post(`/tapes/${tape}/photos`)
      .field('look', 'Original')
      .field('wear', 50)
      .attach('original', await picture(), 'a.jpg')
      .expect(413);
  });

  it('blocks at once and lets back in', async () => {
    const bob = await h.member('Bob');
    const tape = await h.tape(bob);
    const { id } = await find('Bob');
    await boss
      .patch(`/admin/members/${id}`)
      .send({ blocked: true })
      .expect(204);
    await bob.get('/tapes').expect(401);
    const { body } = await login('bob').expect(403);
    expect(body).toMatchObject({ message: 'This account is blocked.' });
    // Not told to somebody who does not know the password
    await h
      .guest()
      .post('/auth/login')
      .send({ email: 'bob@example.com', password: 'a guess' })
      .expect(401);
    // Changing the space does not unblock
    await boss.patch(`/admin/members/${id}`).send({ limitGb: 3 }).expect(204);
    expect((await find('Bob')).blocked).toBe(true);

    await boss
      .patch(`/admin/members/${id}`)
      .send({ blocked: false })
      .expect(204);
    await login('bob').expect(204);
    expect(await h.prisma.tape.count({ where: { id: tape } })).toBe(1);
  });

  it('writes an email', async () => {
    await h.member('Kate');
    const { id } = await find('Kate');
    const path = `/admin/members/${id}/letter`;
    const letter = { subject: 'Hello', text: 'Two\nlines' };
    await boss.post(path).send(letter).expect(204);
    expect(h.posted).toEqual([{ to: 'kate@example.com', ...letter }]);
    await boss.post(path).send({ subject: ' ', text: 'x' }).expect(400);
    h.mailDown = true;
    await boss.post(path).send(letter).expect(422);
  });

  it('deletes the account with its files', async () => {
    const tom = await h.member('Tom');
    const photo = await h.photo(tom, await h.tape(tom));
    const folder = join(h.storage, 'photos', photo);
    expect(existsSync(folder)).toBe(true);
    const { id } = await find('Tom');
    await boss.delete(`/admin/members/${id}`).expect(204);
    await tom.get('/account').expect(401);
    expect(existsSync(folder)).toBe(false);
    await boss.delete(`/admin/members/${id}`).expect(404);
    await boss.patch(`/admin/members/${id}`).send({ limitGb: 5 }).expect(404);
  });

  it('protects administrators', async () => {
    const { id } = await find('Boss');
    const path = `/admin/members/${id}`;
    await boss.patch(path).send({ blocked: true }).expect(403);
    await boss.delete(path).expect(403);
    await boss.patch(path).send({ limitGb: 7 }).expect(204);
    expect(await find('Boss')).toMatchObject({ limit: 7 * GB });
  });
});
