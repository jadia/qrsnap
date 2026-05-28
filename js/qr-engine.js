/**
 * QRSnap — QR Engine
 * Wraps qr-code-styling for instant QR generation.
 */

const QREngine = (() => {
  // Scan-safe byte capacity per EC level for instant mobile/screen scanning (Version 10 limits)
  const MAX_BYTES = { L: 392, M: 312, Q: 224, H: 162 };

  const EC_TOOLTIPS = {
    L: '7% damage tolerance',
    M: '15% damage tolerance',
    Q: '25% damage tolerance',
    H: '30% damage tolerance',
  };

  /** Count bytes in a UTF-8 string */
  function byteLength(str) {
    return new Blob([str]).size;
  }

  /** Format a number with commas: 2331 -> "2,331" */
  function formatNum(n) {
    return n.toLocaleString('en-US');
  }

  /**
   * Create or update a QR code instance.
   * @param {object} opts
   * @param {string} opts.data - text to encode
   * @param {string} opts.ecLevel - 'L','M','Q','H'
   * @param {number} [opts.size=280] - pixel size
   * @param {QRCodeStyling} [opts.instance] - existing instance to update
   * @returns {QRCodeStyling}
   */
  function createQR({ data, ecLevel = 'M', size = 280, instance = null }) {
    const config = {
      width: size,
      height: size,
      data: data,
      type: 'canvas',
      dotsOptions: {
        color: 'hsl(346, 72%, 24%)',
        type: 'rounded',
      },
      cornersSquareOptions: {
        color: 'hsl(346, 72%, 40%)',
        type: 'extra-rounded',
      },
      cornersDotOptions: {
        color: 'hsl(346, 72%, 56%)',
        type: 'dot',
      },
      backgroundOptions: {
        color: '#ffffff',
      },
      qrOptions: {
        errorCorrectionLevel: ecLevel,
      },
    };

    if (instance) {
      instance.update(config);
      return instance;
    }

    return new QRCodeStyling(config);
  }

  /**
   * Download QR as high-res PNG.
   * @param {QRCodeStyling} qr
   * @param {string} [filename='qrsnap']
   */
  async function downloadPNG(qr, filename = 'qrsnap') {
    // Create a high-res version for download
    const hiRes = new QRCodeStyling({
      width: 1024,
      height: 1024,
      data: qr._options.data,
      type: 'canvas',
      dotsOptions: qr._options.dotsOptions,
      cornersSquareOptions: qr._options.cornersSquareOptions,
      cornersDotOptions: qr._options.cornersDotOptions,
      backgroundOptions: qr._options.backgroundOptions,
      qrOptions: qr._options.qrOptions,
    });

    await hiRes.download({
      name: filename,
      extension: 'png',
    });
  }

  /**
   * Get QR as a canvas blob for clipboard.
   * @param {QRCodeStyling} qr
   * @returns {Promise<Blob>}
   */
  async function toBlob(qr) {
    const hiRes = new QRCodeStyling({
      width: 1024,
      height: 1024,
      data: qr._options.data,
      type: 'canvas',
      dotsOptions: qr._options.dotsOptions,
      cornersSquareOptions: qr._options.cornersSquareOptions,
      cornersDotOptions: qr._options.cornersDotOptions,
      backgroundOptions: qr._options.backgroundOptions,
      qrOptions: qr._options.qrOptions,
    });

    // Render to a temp container
    const temp = document.createElement('div');
    hiRes.append(temp);

    // Wait for render
    await new Promise((r) => setTimeout(r, 100));

    const canvas = temp.querySelector('canvas');
    if (!canvas) throw new Error('Canvas not found');

    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    });
  }

  return {
    MAX_BYTES,
    EC_TOOLTIPS,
    byteLength,
    formatNum,
    createQR,
    downloadPNG,
    toBlob,
  };
})();
