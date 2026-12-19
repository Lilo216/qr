const urlInput = document.getElementById('urlInput');
const fgColor = document.getElementById('fgColor');
const fgColorLabel = document.getElementById('fgColorLabel');
const bgColor = document.getElementById('bgColor');
const bgColorLabel = document.getElementById('bgColorLabel');
const qrSize = document.getElementById('qrSize');
const sizeLabel = document.getElementById('sizeLabel');
const ecLevel = document.getElementById('ecLevel');
const logoInput = document.getElementById('logoInput');
const clearLogoBtn = document.getElementById('clearLogoBtn');

const generateBtn = document.getElementById('generateBtn');
const resetBtn = document.getElementById('resetBtn');
const downloadBtn = document.getElementById('downloadBtn');
const copyBtn = document.getElementById('copyBtn');

const emptyState = document.getElementById('emptyState');
const finalCanvas = document.getElementById('finalCanvas');
const hiddenQrContainer = document.getElementById('hiddenQrContainer');
const errorMsg = document.getElementById('errorMsg');
const statusMsg = document.getElementById('statusMsg');

let logoDataUrl = null;
let hasGenerated = false;

// Update label warna & ukuran secara real-time
fgColor.addEventListener('input', () => {
  fgColorLabel.textContent = fgColor.value;
});

bgColor.addEventListener('input', () => {
  bgColorLabel.textContent = bgColor.value;
});

qrSize.addEventListener('input', () => {
  sizeLabel.textContent = `${qrSize.value}px`;
});

// Baca file logo yang diunggah
logoInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) {
    logoDataUrl = null;
    clearLogoBtn.classList.add('hidden');
    return;
  }

  const reader = new FileReader();
  reader.onload = (event) => {
    logoDataUrl = event.target.result;
    clearLogoBtn.classList.remove('hidden');
    ecLevel.value = 'H'; // Otomatis sarankan level H untuk logo
    if (hasGenerated) generateQR();
  };
  reader.readAsDataURL(file);
});

clearLogoBtn.addEventListener('click', () => {
  logoInput.value = '';
  logoDataUrl = null;
  clearLogoBtn.classList.add('hidden');
  if (hasGenerated) generateQR();
});

// Validasi URL sederhana
function normalizeUrl(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: false, error: 'Link tidak boleh kosong.' };

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProtocol);
    if (!parsed.hostname.includes('.')) {
      return { valid: false, error: 'Masukkan format link yang valid (contoh: https://contoh.com).' };
    }
    return { valid: true, url: parsed.href };
  } catch {
    return { valid: false, error: 'Format link tidak valid.' };
  }
}

function getCorrectLevel(level) {
  const map = {
    L: QRCode.CorrectLevel.L,
    M: QRCode.CorrectLevel.M,
    Q: QRCode.CorrectLevel.Q,
    H: QRCode.CorrectLevel.H,
  };
  return map[level] || QRCode.CorrectLevel.H;
}

function setStatus(message, isError = false) {
  statusMsg.textContent = message;
  statusMsg.style.color = isError ? 'var(--danger)' : 'var(--success)';
  if (message) {
    setTimeout(() => {
      if (statusMsg.textContent === message) statusMsg.textContent = '';
    }, 3000);
  }
}

function generateQR() {
  errorMsg.textContent = '';
  const result = normalizeUrl(urlInput.value);
  if (!result.valid) {
    errorMsg.textContent = result.error;
    urlInput.focus();
    return;
  }

  const size = parseInt(qrSize.value, 10);
  const dark = fgColor.value;
  const light = bgColor.value;
  const level = getCorrectLevel(ecLevel.value);

  // Render QR mentah ke container tersembunyi
  hiddenQrContainer.innerHTML = '';
  new QRCode(hiddenQrContainer, {
    text: result.url,
    width: size,
    height: size,
    colorDark: dark,
    colorLight: light,
    correctLevel: level,
  });

  // Tunggu sebentar hingga qrcode.js selesai membuat canvas/img
  requestAnimationFrame(() => {
    const qrCanvas = hiddenQrContainer.querySelector('canvas');
    const qrImg = hiddenQrContainer.querySelector('img');

    const drawToFinal = (source) => {
      const padding = Math.round(size * 0.06);
      const totalSize = size + padding * 2;
      finalCanvas.width = totalSize;
      finalCanvas.height = totalSize;

      const ctx = finalCanvas.getContext('2d');
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, totalSize, totalSize);
      ctx.drawImage(source, padding, padding, size, size);

      const finish = () => {
        emptyState.classList.add('hidden');
        finalCanvas.classList.remove('hidden');
        downloadBtn.disabled = false;
        copyBtn.disabled = false;
        hasGenerated = true;
        setStatus('QR Code berhasil dibuat!');
      };

      // Gambar logo di tengah jika ada
      if (logoDataUrl) {
        const logoImg = new Image();
        logoImg.onload = () => {
          const logoSize = Math.round(size * 0.22);
          const x = (totalSize - logoSize) / 2;
          const y = (totalSize - logoSize) / 2;
          const bgPad = 6;

          ctx.fillStyle = light;
          ctx.beginPath();
          ctx.roundRect(x - bgPad, y - bgPad, logoSize + bgPad * 2, logoSize + bgPad * 2, 8);
          ctx.fill();

          ctx.drawImage(logoImg, x, y, logoSize, logoSize);
          finish();
        };
        logoImg.onerror = finish;
        logoImg.src = logoDataUrl;
      } else {
        finish();
      }
    };

    if (qrCanvas) {
      drawToFinal(qrCanvas);
    } else if (qrImg) {
      if (qrImg.complete) {
        drawToFinal(qrImg);
      } else {
        qrImg.onload = () => drawToFinal(qrImg);
      }
    }
  });
}

function downloadQR() {
  if (!hasGenerated) return;
  const link = document.createElement('a');
  link.href = finalCanvas.toDataURL('image/png');
  link.download = 'qrcode.png';
  link.click();
  setStatus('QR Code berhasil diunduh!');
}

async function copyQR() {
  if (!hasGenerated) return;
  try {
    const blob = await new Promise((resolve) => finalCanvas.toBlob(resolve, 'image/png'));
    if (!navigator.clipboard || !window.ClipboardItem) {
      throw new Error('Clipboard API tidak didukung.');
    }
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    setStatus('Gambar QR Code disalin ke clipboard!');
  } catch {
    setStatus('Browser tidak mendukung salin gambar langsung. Silakan download PNG.', true);
  }
}

function resetAll() {
  urlInput.value = '';
  fgColor.value = '#0f172a';
  fgColorLabel.textContent = '#0f172a';
  bgColor.value = '#ffffff';
  bgColorLabel.textContent = '#ffffff';
  qrSize.value = '256';
  sizeLabel.textContent = '256px';
  ecLevel.value = 'H';
  logoInput.value = '';
  logoDataUrl = null;
  clearLogoBtn.classList.add('hidden');
  errorMsg.textContent = '';
  statusMsg.textContent = '';
  finalCanvas.classList.add('hidden');
  emptyState.classList.remove('hidden');
  downloadBtn.disabled = true;
  copyBtn.disabled = true;
  hasGenerated = false;
  hiddenQrContainer.innerHTML = '';
}

generateBtn.addEventListener('click', generateQR);
downloadBtn.addEventListener('click', downloadQR);
copyBtn.addEventListener('click', copyQR);
resetBtn.addEventListener('click', resetAll);

// Tekan Enter di kolom input untuk langsung generate
urlInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') generateQR();
});
