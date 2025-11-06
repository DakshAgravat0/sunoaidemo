import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Basic security and parsing
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Serve static frontend
app.use(express.static('public'));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Music generation endpoint using Stability AI Stable Audio API
app.post('/api/generate', async (req, res) => {
  try {
    const { prompt, durationSeconds = 10, cfgScale = 7, seed } = req.body || {};

    if (!process.env.STABILITY_API_KEY) {
      return res.status(500).json({ error: 'Missing STABILITY_API_KEY in environment.' });
    }
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'Missing or invalid prompt.' });
    }

    // Build request to Stability API (Stable Audio)
    // Docs evolve; this targets v2beta generate with wav output
    const endpoint = 'https://api.stability.ai/v2beta/stable-audio/generate';

    const body = {
      prompt,
      duration: durationSeconds,
      cfg_scale: cfgScale,
      seed: typeof seed === 'number' ? seed : undefined,
      // Fallback-safe fields; API may ignore unknowns
      mode: 'text-to-audio'
    };

    const apiResponse = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.STABILITY_API_KEY}`,
        'Content-Type': 'application/json',
        'Accept': 'audio/wav'
      },
      body: JSON.stringify(body)
    });

    if (!apiResponse.ok) {
      const errText = await apiResponse.text().catch(() => '');
      return res.status(apiResponse.status).json({ error: 'Upstream error', details: errText });
    }

    // Read binary audio and convert to base64 for easy client handling
    const arrayBuffer = await apiResponse.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const base64 = buffer.toString('base64');

    return res.json({ mimeType: 'audio/wav', audioBase64: base64 });
  } catch (err) {
    console.error('Generation failed', err);
    return res.status(500).json({ error: 'Generation failed', details: (err && err.message) || String(err) });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
