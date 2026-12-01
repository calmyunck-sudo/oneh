import Redis from 'ioredis';

// Vercel 환경변수 REDIS_URL을 사용하여 Redis 클라이언트 생성
let redisClient = null;
function getRedis() {
  if (!redisClient) {
    redisClient = new Redis(process.env.REDIS_URL, {
      maxRetriesPerRequest: 2,
      enableReadyCheck: false
    });
  }
  return redisClient;
}

const STATE_KEY = 'oneh_alliance_shared_state';

export default async function handler(req, res) {
  // CORS 및 캐시 방지 헤더
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  try {
    const redis = getRedis();

    if (req.method === 'GET') {
      const raw = await redis.get(STATE_KEY);
      if (!raw) {
        return res.status(200).json({ ok: true, data: null });
      }
      return res.status(200).json({ ok: true, data: JSON.parse(raw) });
    }

    if (req.method === 'POST') {
      const { data } = req.body || {};
      if (!data) {
        return res.status(400).json({ ok: false, error: 'Missing data payload' });
      }
      const payload = {
        ...data,
        _updatedAt: new Date().toISOString()
      };
      await redis.set(STATE_KEY, JSON.stringify(payload));
      return res.status(200).json({ ok: true, updatedAt: payload._updatedAt });
    }

    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  } catch (err) {
    console.error('Vercel Redis API Error:', err);
    return res.status(500).json({ ok: false, error: err.message });
  }
}