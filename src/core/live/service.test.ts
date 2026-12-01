import { describe, expect, it } from 'vitest';
import { MemoryLive } from '@/test/memory';
import { Service } from './service';

const at = '2026-12-01T12:00:00.000Z';
const t0 = Date.parse(at);
const song = {
  state: 'playing',
  title: 'Enter Sandman',
  artist: 'Metallica',
  cover: 'https://yt3.googleusercontent.com/abc=w544-h544-l90-rj',
  url: 'https://music.youtube.com/watch?v=CHIWNDAwTqQ',
  ms: 332_000,
  pos: 32_000,
  at,
};

const setup = (clock = t0) => {
  const rows = new MemoryLive();
  return { rows, live: new Service(rows, (a, b) => a === b, 'secret', () => clock) };
};

describe('live service', () => {
  it('refuses writes without the right token', async () => {
    const { live, rows } = setup();
    await expect(live.put('', song)).rejects.toMatchObject({ code: 'denied' });
    await expect(live.put('wrong', song)).rejects.toMatchObject({ code: 'denied' });
    await expect(new Service(rows, (a, b) => a === b, null).put('secret', song)).rejects.toMatchObject({ code: 'denied' });
    expect(rows.values.size).toBe(0);
  });

  it('stores only known fields', async () => {
    const { live, rows } = setup();
    await live.put('secret', { ...song, extra: '<script>' });
    expect(rows.values.get('music')).toEqual(song);
  });

  it('refuses what a public page should not show', async () => {
    const { live } = setup();
    const bad = (d: object) => expect(live.put('secret', { ...song, ...d })).rejects.toMatchObject({ code: 'invalid' });
    await bad({ state: 'loud' });
    await bad({ title: '' });
    await bad({ title: 'x'.repeat(201) });
    await bad({ cover: 'http://yt3.googleusercontent.com/a' });
    await bad({ cover: 'https://evil.test/a.googleusercontent.com/' });
    await bad({ cover: 'https://yt3.googleusercontent.com/a" onerror="x' });
    await bad({ url: 'javascript:alert(1)' });
    await bad({ url: 'https://music.youtube.com.evil.test/watch?v=CHIWNDAwTqQ' });
    await bad({ ms: -1 });
    await bad({ at: 'yesterday' });
    await expect(live.put('secret', [song])).rejects.toMatchObject({ code: 'invalid' });
  });

  it('is live only until the track would have ended', async () => {
    const left = song.ms - song.pos;
    const read = async (clock: number, d: object = {}) => {
      const { live } = setup(clock);
      await live.put('secret', { ...song, ...d });
      return (await live.music())?.live;
    };
    expect(await read(t0 + left)).toBe(true);
    expect(await read(t0 + left + 31_000)).toBe(false);
    expect(await read(t0, { state: 'paused' })).toBe(false);
    expect(await read(t0 + 599_000, { ms: undefined, pos: undefined })).toBe(true);
    expect(await read(t0 + 601_000, { ms: undefined, pos: undefined })).toBe(false);
  });

  it('reads nothing when empty or broken', async () => {
    const { live, rows } = setup();
    expect(await live.music()).toBeNull();
    rows.values.set('music', { title: 'no state' });
    expect(await live.music()).toBeNull();
  });
});
