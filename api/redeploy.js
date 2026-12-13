import crypto from 'crypto';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const WEBHOOK_SECRET = process.env.GITHUB_WEBHOOK_SECRET;
  const signature = req.headers['x-hub-signature-256'];

  if (WEBHOOK_SECRET) {
    if (!signature) {
      return res.status(401).json({ error: 'Missing signature' });
    }
    const body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    const expected = 'sha256=' + crypto.createHmac('sha256', WEBHOOK_SECRET).update(body).digest('hex');
    if (signature !== expected) {
      return res.status(401).json({ error: 'Invalid signature' });
    }
  }

  const VERCEL_TOKEN = process.env.VERCEL_TOKEN;
  const TEAM_ID = process.env.VERCEL_TEAM_ID;
  const GH_TOKEN = process.env.GH_TOKEN;
  const PROJECT_NAME = 'desk-site';
  const REPO = 'ZBJDSBJ/desk-site';

  if (!VERCEL_TOKEN || !GH_TOKEN) {
    return res.status(500).json({ error: 'Missing required env vars' });
  }

  const payload = req.body;
  const ref = payload?.ref || '';

  if (ref !== 'refs/heads/main') {
    return res.status(200).json({ message: 'Ignored: not main branch', ref });
  }

  const filesToDeploy = [
    'index.html',
    'engine.js',
    'vercel.json',
    'api/redeploy.js',
    'docs/cloud-schema.sql',
    'tests/engine.test.js',
    'tests/run.js'
  ];

  const ghHeaders = {
    'Authorization': `token ${GH_TOKEN}`,
    'Accept': 'application/vnd.github.v3+json',
    'User-Agent': 'desk-site-webhook'
  };

  const files = [];
  for (const path of filesToDeploy) {
    try {
      const r = await fetch(`https://api.github.com/repos/${REPO}/contents/${path}?ref=main`, {
        headers: ghHeaders
      });
      if (r.ok) {
        const data = await r.json();
        const content = Buffer.from(data.content, 'base64').toString('utf-8');
        files.push({ file: path, data: content });
      }
    } catch (e) {
      // skip missing files
    }
  }

  if (files.length === 0) {
    return res.status(500).json({ error: 'No files fetched from GitHub' });
  }

  const deployPayload = {
    name: PROJECT_NAME,
    files: files,
    projectSettings: {
      framework: null,
      buildCommand: 'echo No build needed',
      outputDirectory: '.'
    },
    target: 'production'
  };

  try {
    const r = await fetch(`https://api.vercel.com/v13/deployments?teamId=${TEAM_ID}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${VERCEL_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(deployPayload)
    });
    const data = await r.json();
    const url = data.url ? (data.url.startsWith('http') ? data.url : `https://${data.url}`) : null;
    return res.status(200).json({
      message: url ? 'Deployment triggered' : 'Deployment may have failed',
      url: url,
      filesCount: files.length,
      error: data.error ? data.error.message : null
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}