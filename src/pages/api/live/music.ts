import { app } from '@/app';
import { done, route } from '@/app/http';

export const GET = route(async () => {
  const music = await app.live.music();
  return new Response(JSON.stringify(music), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=30' },
  });
});

export const POST = route(async ({ request }) => {
  const auth = request.headers.get('authorization') ?? '';
  const token = auth.startsWith('Bearer ') ? auth.slice('Bearer '.length) : '';
  await app.live.put(token, await request.json().catch(() => null));
  return done();
});
