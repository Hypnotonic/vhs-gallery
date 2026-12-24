import { Harness } from './harness';

describe('Health', () => {
  const h = new Harness();
  beforeAll(() => h.start());
  afterAll(() => h.stop());

  it('answers with a live database', () =>
    h.guest().get('/health').expect(200).expect({ status: 'ok' }));

  it('answers 404 to an unknown address', () =>
    h.guest().get('/nothing').expect(404));
});
