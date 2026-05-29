/**
 * QRSnap — Main App Controller
 * Wires up tabs, inputs, QR generation, history, share links, and keyboard shortcuts.
 */

(function () {
  'use strict';

  // ─── State ───
  let quickQR = null; // current QRCodeStyling instance
  let quickECLevel = 'M';
  let bulkECLevel = 'M';
  let bulkInstances = [];
  let bulkCurrentSlideIndex = 0;
  let wifiQR = null;
  let wifiSecType = 'WPA';
  let debounceTimer = null;

  // ─── DOM refs ───
  const $ = (id) => document.getElementById(id);

  const quickInput = $('quick-input');
  const quickCounter = $('quick-counter');
  const quickCapFill = $('quick-capacity-fill');
  const quickContainer = $('quick-qr-container');
  const quickPlaceholder = $('quick-placeholder');
  const quickQRWrap = $('quick-qr-wrap');
  const quickECOptions = $('quick-ec-options');
  const quickECTooltip = $('quick-ec-tooltip');

  const btnDownload = $('btn-download');
  const btnCopy = $('btn-copy');
  const btnShare = $('btn-share');

  const bulkInput = $('bulk-input');
  const bulkCounter = $('bulk-counter');
  const bulkCapFill = $('bulk-capacity-fill');
  const bulkOutputCard = $('bulk-output-card');
  const bulkECOptions = $('bulk-ec-options');
  const btnBulkPrint = $('btn-bulk-print');
  const btnBulkDownload = $('btn-bulk-download');
  
  // Carousel DOM references
  const bulkQrContainer = $('bulk-qr-container');
  const bulkPlaceholder = $('bulk-placeholder');
  const bulkSlideWrap = $('bulk-slide-wrap');
  const bulkQrWrap = $('bulk-qr-wrap');
  const bulkNavControlPill = $('bulk-nav-control-pill');
  const bulkSlideLabel = $('bulk-slide-label');
  const btnBulkPrev = $('btn-bulk-prev');
  const btnBulkNext = $('btn-bulk-next');
  const bulkDotsIndicator = $('bulk-dots-indicator');
  const btnBulkDownloadActive = $('btn-bulk-download-active');
  const bulkPrintGrid = $('bulk-print-grid');

  const historyToggle = $('history-toggle');
  const historyStrip = $('history-strip');
  const historyEmpty = $('history-empty');

  // Wi-Fi DOM references
  const wifiSsidInput = $('wifi-ssid-input');
  const wifiPwdInput = $('wifi-pwd-input');
  const btnWifiPwdToggle = $('btn-wifi-pwd-toggle');
  const wifiSecOptions = $('wifi-sec-options');
  const wifiHiddenCheckbox = $('wifi-hidden-checkbox');
  const wifiPlaceholder = $('wifi-placeholder');
  const wifiQrWrap = $('wifi-qr-wrap');
  const btnWifiDownload = $('btn-wifi-download');
  const btnWifiPrint = $('btn-wifi-print');
  const wifiPrintSsid = $('wifi-print-ssid');
  const wifiPrintPwd = $('wifi-print-pwd');
  const wifiPrintPwdContainer = $('wifi-print-pwd-container');
  const wifiPrintFooter = $('wifi-print-footer');
  const wifiPwdFormGroup = $('wifi-pwd-form-group');

  const shareBanner = $('share-banner');
  const shareBannerClose = $('share-banner-close');

  const toast = $('toast');

  // ─── Tabs ───
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      tabBtns.forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      tabPanels.forEach((p) => p.classList.remove('active'));

      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      const panel = $(btn.getAttribute('aria-controls'));
      panel.classList.add('active');

      // Migrate text inputs between Quick and Bulk tabs to keep input synchronized
      if (btn.id === 'tab-bulk' && quickInput.value && !bulkInput.value) {
        bulkInput.value = quickInput.value;
        updateBulkQR();
      } else if (btn.id === 'tab-quick' && bulkInput.value && !quickInput.value) {
        quickInput.value = bulkInput.value;
        updateQuickQR();
      }
    });
  });

  // ─── Quick QR: Input handling ───
  function updateQuickQR() {
    const text = quickInput.value;
    const bytes = QREngine.byteLength(text);
    const maxBytes = QREngine.MAX_BYTES[quickECLevel];
    const pct = Math.min((bytes / maxBytes) * 100, 100);

    // Update counter
    quickCounter.textContent = `${QREngine.formatNum(bytes)} / ${QREngine.formatNum(maxBytes)}`;
    quickCounter.className = 'byte-counter';
    quickCapFill.className = 'capacity-bar-fill';

    if (pct >= 95) {
      quickCounter.classList.add('danger');
      quickCapFill.classList.add('danger');
    } else if (pct >= 80) {
      quickCounter.classList.add('warning');
      quickCapFill.classList.add('warning');
    }

    quickCapFill.style.width = pct + '%';

    // Generate QR
    if (!text.trim()) {
      quickPlaceholder.style.display = '';
      quickPlaceholder.querySelector('.qr-placeholder-icon').textContent = '⏳';
      quickPlaceholder.querySelector('.qr-placeholder-text').textContent = 'Start typing to generate a QR code';
      quickQRWrap.classList.remove('visible');
      quickContainer.classList.remove('has-qr');
      btnDownload.disabled = true;
      btnCopy.disabled = true;
      btnShare.disabled = true;
      return;
    }

    // Handle scan-safe limit exceeded
    if (bytes > maxBytes) {
      quickPlaceholder.style.display = '';
      quickPlaceholder.querySelector('.qr-placeholder-icon').textContent = '⚠️';
      quickPlaceholder.querySelector('.qr-placeholder-text').innerHTML = `
        <div style="font-weight: 600; color: var(--amber); margin-bottom: 4px;">Limit Exceeded for Safe Scanning</div>
        Text size (${QREngine.formatNum(bytes)} bytes) exceeds the scan-safe limit of <strong>${maxBytes} bytes</strong> for screen scanning.<br>
        <span style="color: var(--accent); font-weight: 600; cursor: pointer; text-decoration: underline; margin-top: 8px; display: inline-block;" id="btn-quick-switch-to-bulk">
          Switch to Bulk QR
        </span> to split it automatically!
      `;
      
      // Wire up click event for the dynamically generated link
      const btnLink = $('btn-quick-switch-to-bulk');
      if (btnLink) {
        btnLink.addEventListener('click', () => {
          $('tab-bulk').click();
        });
      }

      quickQRWrap.classList.remove('visible');
      quickContainer.classList.remove('has-qr');
      btnDownload.disabled = true;
      btnCopy.disabled = true;
      btnShare.disabled = true;
      return;
    }

    quickPlaceholder.style.display = 'none';
    quickQRWrap.classList.add('visible');
    quickContainer.classList.add('has-qr');
    btnDownload.disabled = false;
    btnCopy.disabled = false;
    btnShare.disabled = false;

    if (quickQR) {
      quickQR = QREngine.createQR({
        data: text,
        ecLevel: quickECLevel,
        instance: quickQR,
      });
    } else {
      quickQRWrap.innerHTML = '';
      quickQR = QREngine.createQR({ data: text, ecLevel: quickECLevel });
      quickQR.append(quickQRWrap);
    }

    // Add to history (debounced, only on significant pause)
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => addToHistory(text), 800);
  }

  quickInput.addEventListener('input', updateQuickQR);

  // ─── Quick QR: EC Level ───
  quickECOptions.addEventListener('click', (e) => {
    const btn = e.target.closest('.ec-option');
    if (!btn) return;

    quickECOptions.querySelectorAll('.ec-option').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    quickECLevel = btn.dataset.level;
    quickECTooltip.textContent = QREngine.EC_TOOLTIPS[quickECLevel];
    updateQuickQR();
  });

  // ─── Quick QR: Download ───
  btnDownload.addEventListener('click', async () => {
    if (!quickQR) return;
    await QREngine.downloadPNG(quickQR, 'qrsnap');
    showToast('PNG downloaded!');
  });

  // ─── Quick QR: Copy to Clipboard ───
  btnCopy.addEventListener('click', async () => {
    if (!quickQR) return;
    try {
      const blob = await QREngine.toBlob(quickQR);
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob }),
      ]);
      btnCopy.classList.add('copied');
      btnCopy.querySelector('.btn-icon').textContent = '✓';
      showToast('QR copied to clipboard!');
      setTimeout(() => {
        btnCopy.classList.remove('copied');
        btnCopy.querySelector('.btn-icon').textContent = '📋';
      }, 1500);
    } catch (err) {
      showToast('Copy failed — try downloading instead');
    }
  });

  // ─── Quick QR: Share Link ───
  btnShare.addEventListener('click', () => {
    const text = quickInput.value;
    if (!text) return;
    const encoded = btoa(unescape(encodeURIComponent(text)));
    const url = `${location.origin}${location.pathname}#data=${encoded}`;
    navigator.clipboard.writeText(url).then(() => {
      showToast('Share link copied!');
    }).catch(() => {
      // Fallback: show in a prompt
      prompt('Share this link:', url);
    });
  });

  // ─── Share Link: Load from hash ───
  function loadFromHash() {
    const hash = location.hash;
    if (!hash.startsWith('#data=')) return;
    try {
      const encoded = hash.slice(6); // strip '#data='
      const text = decodeURIComponent(escape(atob(encoded)));
      quickInput.value = text;
      updateQuickQR();
      shareBanner.classList.add('visible');
    } catch {
      // Invalid hash, ignore
    }
  }

  shareBannerClose.addEventListener('click', () => {
    shareBanner.classList.remove('visible');
    history.replaceState(null, '', location.pathname);
  });

  // ─── History ───
  const HISTORY_KEY = 'qrsnap_history';
  const MAX_HISTORY = 10;

  function getHistory() {
    try {
      return JSON.parse(sessionStorage.getItem(HISTORY_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveHistory(items) {
    sessionStorage.setItem(HISTORY_KEY, JSON.stringify(items));
  }

  function addToHistory(text) {
    if (!text.trim()) return;
    let items = getHistory();

    // Don't add duplicates at the front
    if (items.length > 0 && items[0].text === text) return;

    // Remove any existing entry with the same text
    items = items.filter((item) => item.text !== text);

    items.unshift({ text, timestamp: Date.now() });
    if (items.length > MAX_HISTORY) items = items.slice(0, MAX_HISTORY);

    saveHistory(items);
    renderHistory();
  }

  function renderHistory() {
    const items = getHistory();

    if (items.length === 0) {
      historyEmpty.style.display = '';
      // Remove QR items but keep the empty message
      historyStrip.querySelectorAll('.history-item').forEach((el) => el.remove());
      return;
    }

    historyEmpty.style.display = 'none';
    // Remove old QR items
    historyStrip.querySelectorAll('.history-item').forEach((el) => el.remove());

    items.forEach((item) => {
      const el = document.createElement('div');
      el.className = 'history-item';
      el.title = item.text;

      // Generate a small QR for the thumbnail
      const qr = QREngine.createQR({
        data: item.text,
        ecLevel: 'M',
        size: 68,
      });
      qr.append(el);

      // Label
      const label = document.createElement('div');
      label.className = 'history-item-label';
      label.textContent = item.text.length > 20 ? item.text.slice(0, 20) + '…' : item.text;
      el.appendChild(label);

      // Click to restore
      el.addEventListener('click', () => {
        quickInput.value = item.text;
        updateQuickQR();
        // Switch to quick tab
        tabBtns[0].click();
        showToast('Restored from history');
      });

      historyStrip.appendChild(el);
    });
  }

  historyToggle.addEventListener('click', () => {
    historyToggle.classList.toggle('open');
    historyStrip.classList.toggle('visible');
  });

  // ─── Bulk QR: Slider Navigation Helpers ───
  function navigateBulkCarousel(index) {
    if (bulkInstances.length === 0) return;

    // Clamp index
    bulkCurrentSlideIndex = Math.max(0, Math.min(index, bulkInstances.length - 1));

    // Update canvas
    bulkQrWrap.innerHTML = '';
    bulkInstances[bulkCurrentSlideIndex].append(bulkQrWrap);

    // Update label
    bulkSlideLabel.textContent = `QR ${bulkCurrentSlideIndex + 1} of ${bulkInstances.length}`;

    // Enable/disable arrows based on boundaries
    btnBulkPrev.disabled = bulkCurrentSlideIndex === 0;
    btnBulkNext.disabled = bulkCurrentSlideIndex === bulkInstances.length - 1;

    // Update dots indicator active class
    const dots = bulkDotsIndicator.querySelectorAll('.bulk-dot');
    dots.forEach((dot, i) => {
      if (i === bulkCurrentSlideIndex) {
        dot.classList.add('active');
      } else {
        dot.classList.remove('active');
      }
    });

    // Enable Download Current active button
    btnBulkDownloadActive.disabled = false;
  }

  function renderBulkDots() {
    bulkDotsIndicator.innerHTML = '';
    
    // Only show if there are multiple QRs
    if (bulkInstances.length <= 1) {
      bulkDotsIndicator.style.display = 'none';
      return;
    }
    
    bulkDotsIndicator.style.display = 'flex';
    
    for (let i = 0; i < bulkInstances.length; i++) {
      const dot = document.createElement('div');
      dot.className = 'bulk-dot';
      if (i === bulkCurrentSlideIndex) dot.classList.add('active');
      
      dot.addEventListener('click', () => {
        navigateBulkCarousel(i);
      });
      
      bulkDotsIndicator.appendChild(dot);
    }
  }

  // Swipe Gestures Support
  let touchStartX = 0;
  let touchEndX = 0;
  
  bulkQrContainer.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });
  
  bulkQrContainer.addEventListener('touchend', (e) => {
    touchEndX = e.changedTouches[0].screenX;
    handleSwipe();
  }, { passive: true });
  
  function handleSwipe() {
    const threshold = 40;
    if (touchEndX < touchStartX - threshold) {
      // Swiped left -> next slide
      if (bulkCurrentSlideIndex < bulkInstances.length - 1) {
        navigateBulkCarousel(bulkCurrentSlideIndex + 1);
      }
    } else if (touchEndX > touchStartX + threshold) {
      // Swiped right -> prev slide
      if (bulkCurrentSlideIndex > 0) {
        navigateBulkCarousel(bulkCurrentSlideIndex - 1);
      }
    }
  }

  // ─── Bulk QR: Input handling ───
  function updateBulkQR() {
    const text = bulkInput.value;
    const bytes = QREngine.byteLength(text);
    const maxBytes = QREngine.MAX_BYTES[bulkECLevel];

    if (!text.trim()) {
      bulkCounter.textContent = '0 bytes — 0 QR codes needed';
      bulkCapFill.style.width = '0%';
      bulkCapFill.className = 'capacity-bar-fill';
      
      // Stable layout states when empty
      bulkPlaceholder.style.display = 'flex';
      bulkSlideWrap.style.display = 'none';
      bulkNavControlPill.style.display = 'none';
      bulkDotsIndicator.style.display = 'none';
      
      btnBulkPrint.disabled = true;
      btnBulkDownload.disabled = true;
      btnBulkDownloadActive.disabled = true;
      
      bulkInstances = [];
      bulkCurrentSlideIndex = 0;
      bulkPrintGrid.innerHTML = '';
      return;
    }

    const chunks = BulkQR.chunkData(text, bulkECLevel);
    const numChunks = chunks.length;

    // Counter shows total bytes and chunk count
    bulkCounter.textContent = `${QREngine.formatNum(bytes)} bytes — ${numChunks} QR code${numChunks !== 1 ? 's' : ''} needed`;

    // Capacity bar shows how much of the first QR is used (or 100% if multi)
    const firstChunkBytes = QREngine.byteLength(chunks[0]);
    const pct = Math.min((firstChunkBytes / maxBytes) * 100, 100);
    bulkCapFill.style.width = pct + '%';
    bulkCapFill.className = 'capacity-bar-fill';
    if (numChunks > 1) bulkCapFill.classList.add('warning');

    // Create the QR styling instances
    bulkInstances = chunks.map((chunk, i) => {
      return QREngine.createQR({
        data: chunk,
        ecLevel: bulkECLevel,
        size: 240, // optimal readability screen size
      });
    });

    // Render hidden print grid behind the scenes
    BulkQR.renderPrintGrid(chunks, bulkPrintGrid, bulkECLevel);

    // Switch displays
    bulkPlaceholder.style.display = 'none';
    bulkSlideWrap.style.display = 'flex';
    
    // Toggle controls based on count
    if (numChunks > 1) {
      bulkNavControlPill.style.display = 'flex';
    } else {
      bulkNavControlPill.style.display = 'none';
    }

    btnBulkPrint.disabled = false;
    btnBulkDownload.disabled = false;
    btnBulkDownloadActive.disabled = false;

    // Reset slide index to 0 or clamp if we have less chunks now
    if (bulkCurrentSlideIndex >= numChunks) {
      bulkCurrentSlideIndex = 0;
    }

    // Render dots
    renderBulkDots();

    // Show active slide
    navigateBulkCarousel(bulkCurrentSlideIndex);
  }

  let bulkDebounce = null;
  bulkInput.addEventListener('input', () => {
    clearTimeout(bulkDebounce);
    bulkDebounce = setTimeout(updateBulkQR, 150);
  });

  // Bulk EC Level
  bulkECOptions.addEventListener('click', (e) => {
    const btn = e.target.closest('.ec-option');
    if (!btn) return;

    bulkECOptions.querySelectorAll('.ec-option').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    bulkECLevel = btn.dataset.level;
    updateBulkQR();
  });

  // Bulk Navigation Arrows
  btnBulkPrev.addEventListener('click', () => {
    if (bulkCurrentSlideIndex > 0) {
      navigateBulkCarousel(bulkCurrentSlideIndex - 1);
    }
  });

  btnBulkNext.addEventListener('click', () => {
    if (bulkCurrentSlideIndex < bulkInstances.length - 1) {
      navigateBulkCarousel(bulkCurrentSlideIndex + 1);
    }
  });

  // Download active slide
  btnBulkDownloadActive.addEventListener('click', async () => {
    if (bulkInstances.length === 0) return;
    btnBulkDownloadActive.disabled = true;
    showToast(`Downloading QR ${bulkCurrentSlideIndex + 1}…`);
    await QREngine.downloadPNG(bulkInstances[bulkCurrentSlideIndex], `qrsnap-${bulkCurrentSlideIndex + 1}-of-${bulkInstances.length}`);
    btnBulkDownloadActive.disabled = false;
  });

  // Bulk Print
  btnBulkPrint.addEventListener('click', () => {
    // Mark bulk panel as print target
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('print-target'));
    $('panel-bulk').classList.add('print-target');
    window.print();
  });

  // Bulk Download All
  btnBulkDownload.addEventListener('click', async () => {
    if (bulkInstances.length === 0) return;
    btnBulkDownload.disabled = true;
    showToast(`Downloading ${bulkInstances.length} QR codes…`);
    await BulkQR.downloadAll(bulkInstances);
    btnBulkDownload.disabled = false;
    showToast('All PNGs downloaded!');
  });

  // ─── Wi-Fi QR: Input handling & generation ───
  function escapeWiFiString(str) {
    if (!str) return '';
    return str.replace(/\\/g, '\\\\')
              .replace(/;/g, '\\;')
              .replace(/:/g, '\\:')
              .replace(/,/g, '\\,');
  }

  function updateWiFiQR() {
    const ssid = wifiSsidInput.value;
    const pwd = wifiPwdInput.value;
    const isHidden = wifiHiddenCheckbox.checked;

    // Toggle password input based on security type
    if (wifiSecType === 'nopass') {
      wifiPwdFormGroup.style.display = 'none';
      wifiPrintPwdContainer.style.display = 'none';
    } else {
      wifiPwdFormGroup.style.display = 'flex';
      wifiPrintPwdContainer.style.display = 'flex';
    }

    if (!ssid.trim()) {
      wifiPlaceholder.style.display = 'flex';
      wifiQrWrap.style.display = 'none';
      wifiPrintFooter.style.display = 'none';
      
      btnWifiDownload.disabled = true;
      btnWifiPrint.disabled = true;
      wifiQR = null;
      return;
    }

    // Format standard Wi-Fi QR string
    // WIFI:S:<SSID>;T:<WPA|WEP|nopass>;P:<PASSWORD>;H:<true|false|empty>;;
    let wifiString = `WIFI:S:${escapeWiFiString(ssid)};T:${wifiSecType};`;
    if (wifiSecType !== 'nopass') {
      wifiString += `P:${escapeWiFiString(pwd)};`;
    }
    if (isHidden) {
      wifiString += `H:true;`;
    }
    wifiString += `;`;

    // Render screen QR code
    wifiQrWrap.innerHTML = '';
    wifiQR = QREngine.createQR({
      data: wifiString,
      ecLevel: 'M',
      size: 240, // standard scan-safe size
    });
    wifiQR.append(wifiQrWrap);

    // Sync print labels
    wifiPrintSsid.textContent = ssid;
    wifiPrintPwd.textContent = wifiSecType === 'nopass' ? '(No Password)' : (pwd || '(Blank)');

    // Toggle displays
    wifiPlaceholder.style.display = 'none';
    wifiQrWrap.style.display = 'block';
    wifiPrintFooter.style.display = 'flex';
    
    btnWifiDownload.disabled = false;
    btnWifiPrint.disabled = false;
  }

  // Wi-Fi Input Listeners
  wifiSsidInput.addEventListener('input', updateWiFiQR);
  wifiPwdInput.addEventListener('input', updateWiFiQR);
  wifiHiddenCheckbox.addEventListener('change', updateWiFiQR);

  // Security Toggles
  wifiSecOptions.addEventListener('click', (e) => {
    const btn = e.target.closest('.ec-option');
    if (!btn) return;

    wifiSecOptions.querySelectorAll('.ec-option').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    wifiSecType = btn.dataset.sec;
    updateWiFiQR();
  });

  // Password Visibility Toggle
  btnWifiPwdToggle.addEventListener('click', () => {
    const isPwd = wifiPwdInput.type === 'password';
    wifiPwdInput.type = isPwd ? 'text' : 'password';
    btnWifiPwdToggle.textContent = isPwd ? '🙈' : '👁️';
  });

  // Wi-Fi Print Action
  btnWifiPrint.addEventListener('click', () => {
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('print-target'));
    $('panel-wifi').classList.add('print-target');
    window.print();
  });

  // Wi-Fi Download Action
  btnWifiDownload.addEventListener('click', async () => {
    if (!wifiQR) return;
    btnWifiDownload.disabled = true;
    showToast('Downloading Wi-Fi QR code…');
    const sanitizedSsid = wifiSsidInput.value.replace(/[^a-zA-Z0-9]/g, '_');
    await QREngine.downloadPNG(wifiQR, `qrsnap-wifi-${sanitizedSsid}`);
    btnWifiDownload.disabled = false;
  });

  // ─── Keyboard Shortcuts ───
  document.addEventListener('keydown', (e) => {
    // Don't intercept when typing in input/textarea fields
    const isTyping = document.activeElement === quickInput || 
                     document.activeElement === bulkInput || 
                     document.activeElement === wifiSsidInput || 
                     document.activeElement === wifiPwdInput;
    const mod = e.ctrlKey || e.metaKey;

    if (mod && e.key === 's') {
      e.preventDefault();
      if (quickQR && !btnDownload.disabled) btnDownload.click();
    }

    if (mod && e.key === 'l') {
      e.preventDefault();
      if (!btnShare.disabled) btnShare.click();
    }

    // Ctrl+C: if not typing / no text selection, copy QR image
    if (mod && e.key === 'c' && !isTyping) {
      const sel = window.getSelection();
      if (!sel || sel.toString().trim() === '') {
        e.preventDefault();
        if (!btnCopy.disabled) btnCopy.click();
      }
    }

    // Slide navigation with arrow keys (when in Bulk tab and not typing)
    const isBulkTabActive = $('tab-bulk').classList.contains('active');
    if (isBulkTabActive && !isTyping) {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (bulkCurrentSlideIndex > 0) {
          navigateBulkCarousel(bulkCurrentSlideIndex - 1);
        }
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (bulkCurrentSlideIndex < bulkInstances.length - 1) {
          navigateBulkCarousel(bulkCurrentSlideIndex + 1);
        }
      }
    }
  });

  // ─── Toast ───
  let toastTimer = null;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 2500);
  }

  // ─── Init ───
  function init() {
    // Auto-focus the quick input
    quickInput.focus();

    // Load from hash if present
    loadFromHash();

    // Render any existing history
    renderHistory();

    // Dynamically initialize values & counters on load
    updateQuickQR();
    updateBulkQR();

    // Listen for hash changes (back/forward)
    window.addEventListener('hashchange', loadFromHash);
  }

  init();
})();
