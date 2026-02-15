const express = require('express');

// provide a `fetch` function that works with node-fetch v3 (ESM) or built-in
let fetch;
if (typeof global.fetch === 'function') {
  fetch = global.fetch;
} else {
  // dynamic import ensures compatibility with ESM-only node-fetch
  fetch = (...args) =>
    import('node-fetch').then(mod => {
      const fn = mod.default || mod;
      return fn(...args);
    });
}

const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

// GitHub API headers
const getHeaders = () => {
  const headers = {
    'User-Agent': 'GitTerminal-App',
    'Accept': 'application/vnd.github.v3+json'
  };
  if (process.env.GITHUB_TOKEN) {
    headers['Authorization'] = `token ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
};

// serve static assets (index.html, app.js, etc.) from the workspace root
app.use(express.static(path.join(__dirname)));

// simple proxy to GitHub API so that the client never talks directly to github.com
app.get('/api/profile/:username', async (req, res) => {
  const username = req.params.username;
  try {
    const response = await fetch(`https://api.github.com/users/${username}`, {
      headers: getHeaders()
    });
    if (!response.ok) {
      return res.status(response.status).json({ error: 'Profile not found' });
    }
    const data = await response.json();
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/repos/:username', async (req, res) => {
  const username = req.params.username;
  try {
    const response = await fetch(
      `https://api.github.com/users/${username}/repos?sort=updated&direction=desc`,
      { headers: getHeaders() }
    );
    if (!response.ok) {
      return res.status(response.status).json({ error: 'Repos not found' });
    }
    const data = await response.json();
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/events/:username', async (req, res) => {
  const username = req.params.username;
  try {
    const response = await fetch(
      `https://api.github.com/users/${username}/events/public`,
      { headers: getHeaders() }
    );
    if (!response.ok) {
      return res.status(response.status).json({ error: 'Events not found' });
    }
    const data = await response.json();
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});