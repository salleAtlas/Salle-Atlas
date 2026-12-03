if (typeof pdfjsLib !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
}

const resultBox = document.getElementById('result-box');
const startBtn = document.getElementById('start-btn');
const stopBtn = document.getElementById('stop-btn');
const fileInput = document.getElementById('file-input');

const scanner = new Html5Qrcode('qr-reader');

async function verifyToken(token) {
  const res = await fetch('/manager/qr/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ qr_token: token }),
  });

  if (res.headers.get('content-type')?.includes('application/json')) {
    const data = await res.json();
    resultBox.innerHTML = `<div class="alert alert-danger"><strong>${data.message}</strong></div>`;
    return;
  }

  resultBox.innerHTML = await res.text();
}

startBtn.addEventListener('click', async () => {
  startBtn.hidden = true;
  stopBtn.hidden = false;

  try {
    await scanner.start({ facingMode: 'environment' }, { fps: 10, qrbox: 250 }, async (token) => {
      await scanner.stop();
      startBtn.hidden = false;
      stopBtn.hidden = true;
      await verifyToken(token);
    });
  } catch {
    startBtn.hidden = false;
    stopBtn.hidden = true;
    resultBox.innerHTML = '<div class="alert alert-danger"><strong>Camera indisponible.</strong></div>';
  }
});

stopBtn.addEventListener('click', async () => {
  await scanner.stop();
  startBtn.hidden = false;
  stopBtn.hidden = true;
});

fileInput.addEventListener('change', async (e) => {
  let file = e.target.files[0];
  if (!file) return;

  try {
    if (file.type === 'application/pdf') {
      const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
      const page = await pdf.getPage(1);
      const viewport = page.getViewport({ scale: 2 });
      const canvas = Object.assign(document.createElement('canvas'), {
        width: viewport.width,
        height: viewport.height,
      });
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      file = new File([blob], 'qr.png', { type: 'image/png' });
    }

    const token = await scanner.scanFile(file, false);
    await verifyToken(token);
  } catch {
    resultBox.innerHTML =
      '<div class="alert alert-danger"><strong>Impossible de lire un QR code dans ce fichier.</strong></div>';
  }
});
