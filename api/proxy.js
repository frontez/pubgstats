const PUBG_API_ORIGIN = 'https://api.pubg.com';
const ALLOWED_PATH = /^\/shards\/steam\/(?:players|matches\/[A-Za-z0-9_-]+)$/;

function parseAllowedTarget(rawUrl) {
  if (typeof rawUrl !== 'string') {
    return null;
  }

  let target;
  try {
    target = new URL(rawUrl);
  } catch {
    return null;
  }

  if (
    target.protocol !== 'https:' ||
    target.origin !== PUBG_API_ORIGIN ||
    target.username ||
    target.password ||
    !ALLOWED_PATH.test(target.pathname)
  ) {
    return null;
  }

  return target;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const target = parseAllowedTarget(req.query?.url);
  if (!target) {
    return res.status(400).json({ error: 'Invalid url parameter' });
  }

  const apiKey = process.env.PUBG_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Server configuration error' });
  }

  try {
    const response = await fetch(target.toString(), {
      method: 'GET',
      redirect: 'error',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Accept': 'application/vnd.api+json'
      }
    });

    const data = await response.json().catch(() => null);
    res.setHeader('Cache-Control', 'no-store');

    if (!response.ok) {
      return res.status(response.status).json(data ?? { error: 'PUBG API error' });
    }

    return res.status(200).json(data);
  } catch {
    return res.status(502).json({ error: 'Bad Gateway' });
  }
}
