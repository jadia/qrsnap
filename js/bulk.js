/**
 * QRSnap — Bulk QR Module
 * Handles splitting large data into multiple QR codes with [n/N] headers.
 */

const BulkQR = (() => {
  /**
   * Split text into chunks that fit within a single QR capacity.
   * Each chunk gets a header like [1/3] to enable manual reconstruction.
   *
   * @param {string} text - full text to split
   * @param {string} ecLevel - error correction level
   * @returns {string[]} array of chunk strings (each includes header)
   */
  function chunkData(text, ecLevel = 'M') {
    const maxBytes = QREngine.MAX_BYTES[ecLevel];

    if (QREngine.byteLength(text) <= maxBytes) {
      return [text];
    }

    // Estimate chunk count first to know header size
    const rawBytes = QREngine.byteLength(text);
    // Header like [1/10] is max 7 bytes. Reserve 10 bytes to be safe.
    const headerReserve = 10;
    const usableBytes = maxBytes - headerReserve;

    // Split by characters, validating byte count per chunk
    const chunks = [];
    let pos = 0;

    while (pos < text.length) {
      let end = pos;
      let currentBytes = 0;

      // Advance character by character until we hit the byte limit
      while (end < text.length) {
        const charBytes = QREngine.byteLength(text[end]);
        if (currentBytes + charBytes > usableBytes) break;
        currentBytes += charBytes;
        end++;
      }

      if (end === pos) {
        // Single character exceeds limit — shouldn't happen with reasonable limits, but handle gracefully
        end = pos + 1;
      }

      chunks.push(text.slice(pos, end));
      pos = end;
    }

    // Add headers
    const total = chunks.length;
    return chunks.map((chunk, i) => `[${i + 1}/${total}]${chunk}`);
  }

  /**
   * Render bulk QR codes into the print grid container.
   *
   * @param {string[]} chunks - array of chunk strings
   * @param {HTMLElement} gridEl - print grid element
   * @param {string} ecLevel - error correction level
   * @returns {QRCodeStyling[]} array of QR instances
   */
  function renderPrintGrid(chunks, gridEl, ecLevel = 'M') {
    gridEl.innerHTML = '';
    const instances = [];

    chunks.forEach((chunk, i) => {
      const item = document.createElement('div');
      item.className = 'qr-grid-item';

      const label = document.createElement('div');
      label.className = 'qr-grid-label';
      label.textContent = `QR ${i + 1} of ${chunks.length}`;
      item.appendChild(label);

      const qrWrap = document.createElement('div');
      item.appendChild(qrWrap);

      const qr = QREngine.createQR({
        data: chunk,
        ecLevel,
        size: 240,
      });
      qr.append(qrWrap);
      instances.push(qr);

      gridEl.appendChild(item);
    });

    return instances;
  }

  /**
   * Download all QR codes as individual PNGs.
   * (No zip library dependency — downloads them sequentially.)
   *
   * @param {QRCodeStyling[]} instances
   */
  async function downloadAll(instances) {
    for (let i = 0; i < instances.length; i++) {
      await QREngine.downloadPNG(instances[i], `qrsnap-${i + 1}-of-${instances.length}`);
      // Small delay to prevent browser blocking multiple downloads
      await new Promise((r) => setTimeout(r, 300));
    }
  }

  return { chunkData, renderPrintGrid, downloadAll };
})();
