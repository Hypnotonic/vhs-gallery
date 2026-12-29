import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { TapeDto } from '../src/modules/tapes/tapes.dto';
import { Agent, Harness, picture } from './harness';

describe('Where files are kept', () => {
  const h = new Harness();
  let anna: Agent;
  let tape: string;
  beforeAll(async () => {
    await h.start({ STORAGE_LIMIT_GB: '0.001' });
    anna = await h.member('Anna', 'Device');
    tape = await h.tape(anna);
  });
  afterAll(() => h.stop());

  const photo = (part: object = {}) => ({
    id: randomUUID(),
    look: 'HomeVideo',
    wear: 30,
    type: 'image/jpeg',
    size: 1000,
    ...part,
  });
  const song = (part: object = {}) => ({
    id: randomUUID(),
    name: 'Slow waves',
    type: 'audio/mpeg',
    size: 500,
    duration: 60,
    peaks: [0.1, 0.5],
    ...part,
  });

  it('is chosen before the first file and only once', async () => {
    const guest = h.guest();
    await guest
      .post('/auth/register')
      .send({ name: 'C', email: 'c@example.com', password: 'rewind me' })
      .expect(204);
    const keeper = async () =>
      ((await guest.get('/account').expect(200)).body as { keeper: unknown })
        .keeper;
    expect(await keeper()).toBeNull();
    const own = await h.tape(guest);
    await guest.post(`/tapes/${own}/photos/local`).send(photo()).expect(409);
    await guest.post('/account/keeper').send({ keeper: 'Moon' }).expect(400);
    await guest.patch('/account').send({ keeper: 'Device' }).expect(400);

    const answers = await Promise.all(
      ['Device', 'Server'].map((keeper) =>
        guest.post('/account/keeper').send({ keeper }),
      ),
    );
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 409]);
    const chosen = await keeper();
    await guest.post('/account/keeper').send({ keeper: 'Server' }).expect(409);
    expect(await keeper()).toBe(chosen);
  });

  it('remembers a photo and a song without their files', async () => {
    const picked = photo();
    const music = song();
    await anna.post(`/tapes/${tape}/photos/local`).send(picked).expect(201);
    await anna.post(`/tapes/${tape}/songs/local`).send(music).expect(201);
    await anna
      .put(`/tapes/${tape}/playlist`)
      .send({ songs: [{ id: music.id, start: 5 }], shuffle: false })
      .expect(200);

    const [shown] = (await anna.get('/tapes').expect(200)).body as TapeDto[];
    expect(shown.photos).toEqual([
      {
        id: picked.id,
        look: 'HomeVideo',
        wear: 30,
        recordedWear: 30,
        local: true,
        date: null,
      },
    ]);
    expect(shown.songs).toMatchObject([{ id: music.id, local: true }]);
    const { body } = await anna.get('/account').expect(200);
    expect(body).toMatchObject({ keeper: 'Device', used: 1500 });

    expect(existsSync(join(h.storage, 'photos', picked.id))).toBe(false);
    await anna.get(`/photos/${picked.id}/view`).expect(404);
    await anna.get(`/songs/${music.id}`).expect(404);
    await anna.delete(`/photos/${picked.id}`).expect(204);
    await anna.post(`/photos/${picked.id}/restore`).expect(204);
  });

  it('does not mix the two and keeps the limit', async () => {
    await anna
      .post(`/tapes/${tape}/photos`)
      .field('look', 'Original')
      .field('wear', 50)
      .attach('original', await picture(), 'a.jpg')
      .expect(409);
    const url = `/tapes/${tape}/photos/local`;
    await anna
      .post(url)
      .send(photo({ size: 2_000_000 }))
      .expect(413);

    const bob = await h.member('Bob');
    const other = await h.tape(bob);
    await bob.post(`/tapes/${other}/photos/local`).send(photo()).expect(409);
    await bob.post(`/tapes/${other}/songs/local`).send(song()).expect(409);
    await bob.post(url).send(photo()).expect(404);
  });

  it('does not believe everything', async () => {
    for (const bad of [
      { id: 'x' },
      { size: -5 },
      { size: 1.5 },
      { type: 'text/html' },
    ]) {
      await anna
        .post(`/tapes/${tape}/photos/local`)
        .send(photo(bad))
        .expect(400);
      await anna.post(`/tapes/${tape}/songs/local`).send(song(bad)).expect(400);
    }
    const twice = photo();
    const url = `/tapes/${tape}/photos/local`;
    await anna.post(url).send(twice).expect(201);
    expect((await anna.post(url).send(twice)).status).toBe(409);
  });
});
