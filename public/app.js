const promptEl = document.getElementById('prompt');
const durationEl = document.getElementById('duration');
const cfgEl = document.getElementById('cfg');
const btn = document.getElementById('generateBtn');
const statusEl = document.getElementById('status');
const playerSection = document.getElementById('playerSection');
const player = document.getElementById('player');
const downloadLink = document.getElementById('downloadLink');

function setStatus(text) {
  statusEl.textContent = text;
}

async function generate() {
  const prompt = (promptEl.value || '').trim();
  const durationSeconds = Number(durationEl.value) || 10;
  const cfgScale = Number(cfgEl.value) || 7;

  if (!prompt) {
    setStatus('Please enter a prompt.');
    return;
  }

  btn.disabled = true;
  setStatus('Generating... this can take ~10-30s');

  try {
    const resp = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, durationSeconds, cfgScale })
    });

    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      throw new Error(err && (err.details || err.error) || `HTTP ${resp.status}`);
    }

    const data = await resp.json();
    const { mimeType, audioBase64 } = data || {};
    if (!audioBase64) throw new Error('No audio returned');

    const byteCharacters = atob(audioBase64);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: mimeType || 'audio/wav' });

    const url = URL.createObjectURL(blob);
    player.src = url;
    playerSection.hidden = false;
    downloadLink.href = url;

    setStatus('Done!');
  } catch (e) {
    console.error(e);
    setStatus(`Error: ${e.message || e}`);
  } finally {
    btn.disabled = false;
  }
}

btn.addEventListener('click', generate);
