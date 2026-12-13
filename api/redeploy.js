export default function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const VERCEL_TOKEN = process.env.VERCEL_TOKEN;
  const TEAM_ID = process.env.VERCEL_TEAM_ID;
  const PROJECT_NAME = 'desk-site';

  if (!VERCEL_TOKEN) {
    return res.status(500).json({ error: 'VERCEL_TOKEN not configured' });
  }

  const payload = req.body;
  const ref = payload?.ref || '';
  const isMainBranch = ref === 'refs/heads/main';

  if (!isMainBranch) {
    return res.status(200).json({ message: 'Ignored: not main branch', ref });
  }

  const deployPayload = {
    name: PROJECT_NAME,
    target: 'production',
    gitSource: {
      type: 'github',
      org: 'ZBJDSBJ',
      repo: 'desk-site',
      ref: 'main'
    }
  };

  fetch(`https://api.vercel.com/v13/deployments?teamId=${TEAM_ID}`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${VERCEL_TOKEN}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(deployPayload)
  })
    .then(r => r.json())
    .then(data => {
      res.status(200).json({ message: 'Deployment triggered', url: data.url || data.error });
    })
    .catch(err => {
      res.status(500).json({ error: err.message });
    });
}