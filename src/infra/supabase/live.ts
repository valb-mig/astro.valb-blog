import type { Live as Port } from '@/core/live/port';
import { must, type Db } from './client';

export class Live implements Port {
  constructor(private db: Db) {}

  async get(key: string): Promise<unknown> {
    const r = must(await this.db.from('live').select('value').eq('key', key).maybeSingle()) as { value: unknown } | null;
    return r?.value ?? null;
  }

  async put(key: string, value: unknown): Promise<void> {
    must(await this.db.from('live').upsert({ key, value, updated_at: new Date().toISOString() }));
  }
}
