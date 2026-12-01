import { Fault } from '@/core/error';

export type State = 'playing' | 'paused' | 'stopped';

export type Music = {
  state: State;
  title: string;
  artist?: string;
  album?: string;
  cover?: string;
  url?: string;
  ms?: number;
  pos?: number;
  at: string;
};

export type Now = Music & { live: boolean };

const states = ['playing', 'paused', 'stopped'];
const cover = /^https:\/\/(i\.ytimg\.com|[a-z0-9-]+\.googleusercontent\.com)\/[^\s"'<>]*$/;
const link = /^https:\/\/music\.youtube\.com\/watch\?v=[\w-]{11}$/;
const day = 86_400_000;
const slack = 30_000;
const blind = 600_000;

const bad = (k: string): never => {
  throw new Fault('invalid', `music.${k}`);
};

const str = (v: unknown, k: string, max: number, re?: RegExp) => {
  if (v === undefined) return undefined;
  if (typeof v !== 'string' || !v.length || v.length > max || (re && !re.test(v))) return bad(k);
  return v;
};

const int = (v: unknown, k: string) => {
  if (v === undefined) return undefined;
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > day) return bad(k);
  return v;
};

export function music(input: unknown): Music {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return bad('data');
  const d = input as { [key: string]: unknown };
  if (!states.includes(d.state as string)) bad('state');
  if (typeof d.at !== 'string' || Number.isNaN(Date.parse(d.at))) bad('at');
  const m = {
    state: d.state as State,
    title: str(d.title, 'title', 200) ?? bad('title'),
    artist: str(d.artist, 'artist', 200),
    album: str(d.album, 'album', 200),
    cover: str(d.cover, 'cover', 500, cover),
    url: str(d.url, 'url', 100, link),
    ms: int(d.ms, 'ms'),
    pos: int(d.pos, 'pos'),
    at: d.at as string,
  };
  return Object.fromEntries(Object.entries(m).filter(([, v]) => v !== undefined)) as Music;
}

export function now(m: Music, at: number): Now {
  const start = Date.parse(m.at);
  const end = m.ms === undefined ? start + blind : start + m.ms - (m.pos ?? 0) + slack;
  return { ...m, live: m.state === 'playing' && at < end };
}
