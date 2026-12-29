import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { CleanupService } from '../src/modules/cleanup/cleanup.service';
import type { TapeDto } from '../src/modules/tapes/tapes.dto';
import { Agent, Harness, picture } from './harness';

describe('Tapes', () => {
  const h = new Harness();
  let anna: Agent;
  let bob: Agent;
  beforeAll(async () => {
    // About 1 MB, so that the limit can be reached
    await h.start({ STORAGE_LIMIT_GB: '0.001' });
    anna = await h.member();
    bob = await h.member('Bob');
  });
  afterAll(() => h.stop());

  const shelf = async (agent = anna) =>
    (await agent.get('/tapes').expect(200)).body as TapeDto[];
  const photosOf = async (id: string) =>
    (await shelf()).find((t) => t.id === id)?.photos.map((p) => p.id);
  const song = (tape: string, name: string, bytes = 1000) =>
    anna
      .post(`/tapes/${tape}/songs`)
      .field('name', name)
      .field('duration', 60)
      .field('peaks', '[0.1,0.5]')
      .attach('file', Buffer.alloc(bytes, 'x'), {
        filename: 'a.mp3',
        contentType: 'audio/mpeg',
      });

  it('stands on the shelf from the newest to the oldest', async () => {
    const old = await h.tape(anna, 'Old', '1990-01-31');
    const fresh = await h.tape(anna, 'Fresh', '2003-05-11');
    expect((await shelf()).map((t) => [t.id, t.date])).toEqual([
      [fresh, '2003-05-11'],
      [old, '1990-01-31'],
    ]);
    expect(await shelf(bob)).toEqual([]);
  });

  it('checks the label', async () => {
    const good = {
      name: 'A',
      genre: 'Home',
      date: '1999-12-31',
      color: '#E4432B',
      sleeve: 'Sunset',
    };
    for (const bad of [
      { name: '  ' },
      { genre: 'Horror' },
      { date: '1999-02-30' },
      { date: '1999' },
      { color: 'red;}' },
      { sleeve: 'Velvet' },
    ]) {
      await anna
        .post('/tapes')
        .send({ ...good, ...bad })
        .expect(400);
    }
  });

  it('can be deleted and brought back', async () => {
    const id = await h.tape(anna, 'Undo');
    await anna.delete(`/tapes/${id}`).expect(204);
    expect((await shelf()).some((t) => t.id === id)).toBe(false);
    await anna.patch(`/tapes/${id}`).send({ name: 'B' }).expect(404);
    await anna.post(`/tapes/${id}/restore`).expect(200);
    expect((await shelf()).some((t) => t.id === id)).toBe(true);
  });

  it('keeps photos in order through cover, move, delete and undo', async () => {
    const from = await h.tape(anna, 'From');
    const to = await h.tape(anna, 'To');
    const [a, b, c] = [
      await h.photo(anna, from),
      await h.photo(anna, from),
      await h.photo(anna, from),
    ];
    const place = (id: string, tapeId: string, position: number) =>
      anna.patch(`/photos/${id}`).send({ tapeId, position }).expect(204);

    await place(c, from, 0);
    expect(await photosOf(from)).toEqual([c, a, b]);
    await place(a, to, 0);
    expect(await photosOf(from)).toEqual([c, b]);
    expect(await photosOf(to)).toEqual([a]);
    await place(a, from, 1);
    expect(await photosOf(from)).toEqual([c, a, b]);
    await anna.delete(`/photos/${c}`).expect(204);
    expect(await photosOf(from)).toEqual([a, b]);
    await anna.post(`/photos/${c}/restore`).expect(204);
    expect(await photosOf(from)).toEqual([c, a, b]);
  });

  it('gives a photo a date of its own', async () => {
    const id = await h.tape(anna, 'Dates');
    const other = await h.tape(anna, 'Other dates', '2001-01-01');
    const photo = await h.photo(anna, id);
    const dates = async (tape = id) =>
      (await shelf()).find((t) => t.id === tape)?.photos.map((p) => p.date);
    const set = (date: unknown, agent = anna) =>
      agent.patch(`/photos/${photo}/date`).send({ date });

    expect(await dates()).toEqual([null]);
    await set('1994-08-20').expect(204);
    expect(await dates()).toEqual(['1994-08-20']);
    for (const bad of ['1994-02-30', '1994', '', 5, undefined]) {
      await set(bad).expect(400);
    }
    await set('1990-01-01', bob).expect(404);
    await anna
      .patch(`/photos/${photo}`)
      .send({ tapeId: other, position: 0 })
      .expect(204);
    expect(await dates(other)).toEqual(['1994-08-20']);
    await set(null).expect(204);
    expect(await dates(other)).toEqual([null]);
  });

  it('remembers how worn a photo looks', async () => {
    const id = await h.tape(anna, 'Wear');
    const photo = await h.photo(anna, id);
    const wear = async () => {
      const found = (await shelf()).find((t) => t.id === id)?.photos[0];
      return [found?.wear, found?.recordedWear];
    };
    const set = (value: unknown, agent = anna) =>
      agent.patch(`/photos/${photo}/wear`).send({ wear: value });

    expect(await wear()).toEqual([50, 50]);
    await set(80).expect(204);
    expect(await wear()).toEqual([80, 50]);
    for (const bad of [-1, 101, 1.5, 'much', null, undefined]) {
      await set(bad).expect(400);
    }
    await set(10, bob).expect(404);
    expect(await wear()).toEqual([80, 50]);
  });

  it('does not lose places when photos arrive together', async () => {
    const id = await h.tape(anna, 'Together');
    await Promise.all([1, 2, 3, 4].map(() => h.photo(anna, id)));
    const photos = await h.prisma.photo.findMany({ where: { tapeId: id } });
    expect(photos.map((p) => p.position).sort()).toEqual([0, 1, 2, 3]);
  });

  it('keeps the original next to the photo with a look', async () => {
    const id = await h.tape(anna, 'Look');
    const original = await picture(2000, 100);
    const post = () =>
      anna
        .post(`/tapes/${id}/photos`)
        .field('look', 'WornTape')
        .field('wear', 70)
        .attach('original', original, 'a.jpg');
    await post().expect(400);
    const { body } = await post()
      .attach('styled', await picture(90, 90), 'b.jpg')
      .expect(201);
    expect(body).toMatchObject({ wear: 70, recordedWear: 70 });
    const { id: photo } = body as { id: string };

    const file = await anna.get(`/photos/${photo}/original`).expect(200);
    expect(file.headers['content-type']).toBe('image/jpeg');
    expect(file.headers['x-content-type-options']).toBe('nosniff');
    expect(Buffer.compare(file.body as Buffer, original)).toBe(0);
    for (const version of ['view', 'clean', 'thumb']) {
      await anna
        .get(`/photos/${photo}/${version}`)
        .expect(200)
        .expect('content-type', 'image/webp');
    }
    await anna.get(`/photos/${photo}/passwd`).expect(400);
  });

  it('takes photos only', async () => {
    const id = await h.tape(anna, 'Bad files');
    const send = (data: Buffer) =>
      anna
        .post(`/tapes/${id}/photos`)
        .field('look', 'Original')
        .field('wear', 50)
        .attach('original', data, 'a.jpg');
    await send(Buffer.from('<svg onload="alert(1)"/>          ')).expect(400);
    await send((await picture()).subarray(0, 60)).expect(400);
    await send(Buffer.alloc(26 * 1024 * 1024)).expect(413);
    expect(await photosOf(id)).toEqual([]);
  });

  it('is nobody else’s business', async () => {
    const id = await h.tape(anna, 'Private');
    const photo = await h.photo(anna, id);
    const theirs = await h.tape(bob, 'Bob');
    await bob.get(`/photos/${photo}/view`).expect(404);
    await bob.delete(`/photos/${photo}`).expect(404);
    await bob.post(`/photos/${photo}/restore`).expect(404);
    await bob.patch(`/tapes/${id}`).send({ name: 'Mine' }).expect(404);
    await bob.delete(`/tapes/${id}`).expect(404);
    await bob.post(`/tapes/${id}/restore`).expect(404);
    await anna
      .patch(`/photos/${photo}`)
      .send({ tapeId: theirs, position: 0 })
      .expect(404);
    await bob
      .put(`/tapes/${id}/playlist`)
      .send({ songs: [], shuffle: false })
      .expect(404);
    await h.guest().get(`/photos/${photo}/view`).expect(401);
  });

  it('saves, plays, reorders and restores a playlist', async () => {
    const id = await h.tape(anna, 'Music');
    const ids: string[] = [];
    for (const name of ['One', 'Two']) {
      const { body } = await song(id, name).expect(201);
      ids.push((body as { id: string }).id);
    }
    const songs = async () =>
      (await shelf()).find((t) => t.id === id)?.songs.map((s) => s.id);
    const save = (list: string[], start = 0) =>
      anna
        .put(`/tapes/${id}/playlist`)
        .send({ songs: list.map((x) => ({ id: x, start })), shuffle: true });

    expect(await songs()).toEqual([]);
    await save([ids[1], ids[0]], 500)
      .expect(200)
      .expect(({ body }) =>
        expect(body).toMatchObject({
          shuffle: true,
          songs: [{ start: 60 }, {}],
        }),
      );
    expect(await songs()).toEqual([ids[1], ids[0]]);
    await save([]).expect(200);
    expect(await songs()).toEqual([]);
    await save(ids).expect(200);
    expect(await songs()).toEqual(ids);

    await anna
      .get(`/songs/${ids[0]}`)
      .set('Range', 'bytes=10-19')
      .expect(206)
      .expect('content-range', 'bytes 10-19/1000');
    await bob.get(`/songs/${ids[0]}`).expect(404);
    await save([...ids, ids[0]]).expect(400);
  });

  it('refuses what is not music', async () => {
    const id = await h.tape(anna, 'Not music');
    await anna
      .post(`/tapes/${id}/songs`)
      .field('name', 'x')
      .field('duration', 1)
      .field('peaks', '[]')
      .attach('file', Buffer.from('<script>'), {
        filename: 'a.html',
        contentType: 'text/html',
      })
      .expect(400);
  });

  it('counts the space and says when it is over', async () => {
    const id = await h.tape(anna, 'Full');
    const { body } = await song(id, 'Long', 900_000).expect(201);
    await anna
      .put(`/tapes/${id}/playlist`)
      .send({
        songs: [{ id: (body as { id: string }).id, start: 0 }],
        shuffle: false,
      })
      .expect(200);
    const { body: account } = await anna.get('/account');
    expect((account as { used: number }).used).toBeGreaterThan(900_000);
    await song(id, 'One more', 900_000).expect(413);
  });

  it('cleans up files of what was deleted, and only that', async () => {
    const id = await h.tape(anna, 'Gone');
    const gone = await h.photo(anna, id);
    const kept = await h.photo(anna, id);
    await anna.delete(`/photos/${gone}`).expect(204);
    const cleanup = h.app.get(CleanupService);
    const has = (photo: string) => existsSync(join(h.storage, 'photos', photo));

    await cleanup.run();
    expect(has(gone)).toBe(true);
    await cleanup.run(new Date(Date.now() + 1000));
    expect([has(gone), has(kept)]).toEqual([false, true]);
    await anna.post(`/photos/${gone}/restore`).expect(404);
  });

  it('goes away with the account', async () => {
    await anna.delete('/account').expect(204);
    await anna.get('/account').expect(401);
    expect(readdirSync(join(h.storage, 'photos'))).toEqual([]);
    expect(readdirSync(join(h.storage, 'songs'))).toEqual([]);
    expect(await shelf(bob)).toHaveLength(1);
  });
});
