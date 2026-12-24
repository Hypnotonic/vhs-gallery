import { HttpException, HttpStatus } from '@nestjs/common';

/** Counts tries per key in memory; enough while there is one server. */
export class Attempts {
  private readonly tries = new Map<string, { count: number; until: number }>();

  constructor(
    private readonly max: number,
    private readonly minutes: number,
  ) {}

  /** Counts one more try; false when there were too many. */
  take(key: string): boolean {
    const now = Date.now();
    if (this.tries.size > 10_000) {
      for (const [k, { until }] of this.tries) {
        if (until < now) this.tries.delete(k);
      }
    }
    const last = this.tries.get(key);
    const entry =
      last && last.until > now
        ? last
        : { count: 0, until: now + this.minutes * 60_000 };
    entry.count += 1;
    this.tries.set(key, entry);
    return entry.count <= this.max;
  }

  takeOrFail(key: string): void {
    if (this.take(key)) return;
    throw new HttpException(
      `Too many tries. Wait ${this.minutes} minutes and try again.`,
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }

  clear(key: string): void {
    this.tries.delete(key);
  }
}
