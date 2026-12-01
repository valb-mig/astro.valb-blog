import { Fault } from '@/core/error';
import { music, now, type Now } from './music';
import type { Live } from './port';

export class Service {
  constructor(
    private rows: Live,
    private equal: (a: string, b: string) => boolean,
    private token: string | null,
    private clock: () => number = Date.now,
  ) {}

  async put(token: string, input: unknown): Promise<void> {
    if (!this.token || !token || !this.equal(token, this.token)) throw new Fault('denied', 'Unauthorized');
    await this.rows.put('music', music(input));
  }

  async music(): Promise<Now | null> {
    const v = await this.rows.get('music');
    if (!v) return null;
    try {
      return now(music(v), this.clock());
    } catch {
      return null;
    }
  }
}
