const statusEl = document.getElementById('status');
const baseUrlEl = document.getElementById('baseUrl');
const saveBtn = document.getElementById('save');
const scanBtn = document.getElementById('scan');
const testBtn = document.getElementById('test');

function setStatus(msg, cls = 'muted') {
  statusEl.className = `status ${cls}`;
  statusEl.textContent = msg;
}

// Persist BASE_URL in localStorage
const STORAGE_KEY = 'snipeit_base_url';
baseUrlEl.value = localStorage.getItem(STORAGE_KEY) || '';
saveBtn.addEventListener('click', () => {
  const val = baseUrlEl.value.trim();
  if (!val) { setStatus('Veuillez saisir BASE_URL', 'warn'); return; }
  localStorage.setItem(STORAGE_KEY, val);
  setStatus('BASE_URL enregistrée', 'ok');
});

testBtn.addEventListener('click', () => {
  const base = (localStorage.getItem(STORAGE_KEY) || '').trim().replace(/\/$/, '');
  if (!base) { setStatus('BASE_URL manquante', 'warn'); return; }
  const url = `${base}/nfc-bridge?uid=TEST`;
  window.open(url, '_blank');
});

async function scanNFC() {
  if (!('NDEFReader' in window)) {
    setStatus('Web NFC non supporté. Utilisez Chrome Android (HTTPS) ou un appareil compatible.', 'err');
    return;
  }
  try {
    const base = (localStorage.getItem(STORAGE_KEY) || '').trim().replace(/\/$/, '');
    if (!base) { setStatus('BASE_URL manquante', 'warn'); return; }

    const ndef = new NDEFReader();
    await ndef.scan(); // nécessite un geste utilisateur
    setStatus('Scan NFC démarré. Approchez un tag...', 'ok');

    ndef.onreadingerror = () => setStatus('Erreur de lecture NFC', 'err');
    ndef.onreading = (event) => {
      // Chrome expose event.serialNumber (si dispo). Sinon, aucun UID fiable via Web NFC standard.
      const uid = event.serialNumber || null;
      if (!uid) {
        setStatus('UID indisponible via Web NFC sur cet appareil/Chrome.', 'err');
        return;
      }
      const url = `${base}/nfc-bridge?uid=${encodeURIComponent(uid)}`;
      setStatus(`Ouverture: ${url}`, 'ok');
      window.open(url, '_blank');
    };
  } catch (err) {
    if (err?.name === 'NotAllowedError') {
      setStatus('Permission NFC refusée. Réessayez et acceptez la permission.', 'warn');
    } else if (err?.name === 'NotSupportedError') {
      setStatus('Web NFC non supporté par ce navigateur.', 'err');
    } else {
      setStatus(`Erreur: ${err.message || err}`, 'err');
    }
  }
}

scanBtn.addEventListener('click', scanNFC);

// PWA installable / SW
(async () => {
  if ('serviceWorker' in navigator) {
    try { await navigator.serviceWorker.register('./sw.js'); } catch {}
  }
})();
