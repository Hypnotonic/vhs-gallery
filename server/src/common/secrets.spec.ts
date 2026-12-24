import { checkPassword, hashPassword } from './secrets';

describe('passwords', () => {
  it('accepts the right one only, and never stores it', async () => {
    const stored = await hashPassword('rewind me');
    expect(stored).not.toContain('rewind');
    expect(await checkPassword('rewind me', stored)).toBe(true);
    expect(await checkPassword('Rewind me', stored)).toBe(false);
  });

  it('gives the same password different hashes', async () => {
    expect(await hashPassword('12345678')).not.toBe(
      await hashPassword('12345678'),
    );
  });
});
