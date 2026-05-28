# QRSnap ⚡

[![License: MIT](https://img.shields.io/badge/License-MIT-pink.svg)](LICENSE)
[![GitHub Pages](https://img.shields.io/badge/Deploy-GitHub_Pages-rose.svg)](https://pages.github.com/)

An ultra-fast, zero-friction, static web application designed to instantly generate scannable QR codes in real-time. Purpose-built to quickly transfer links, notes, or large blocks of text from a desktop computer to a mobile phone with zero Cumulative Layout Shift (CLS) and **100% reliable scan scannability**.

Featuring a sleek, premium, light-themed visual system with vibrant pink accents, customized rounded dots, and fluid micro-animations.

---

## 🎯 The Purpose & Problem Solved

### The Problem with Long Texts
Standard QR code generators allow you to encode up to 2,331 alphanumeric characters (Version 40). However, at high capacities, the QR grid becomes incredibly dense ($177 \times 177$ tiny modules). When displayed on digital screens, these sub-pixel modules shrink to under `1.5px` wide, making them **practically unreadable** for standard mobile cameras under typical screen glare or low-lighting environments.

### The QRSnap Solution
1. **Dynamic Scan-Safe Limits**: Restricts individual QR codes to **Version 10 limits** (~300 bytes), guaranteeing massive module sizes (`~4.9px` per module at `280px` canvas size) which scan **instantly (under 100ms)** on any smartphone.
2. **Instant Warning & Redirection**: If you exceed this safe capacity in **Quick QR** mode, it hides the dense QR code and displays a helpful warning card guiding you to the Bulk tab.
3. **Interactive Carousel & Chunks**: The **Bulk QR** engine automatically segments your text into clean, safe QR chunks equipped with `[n/N]` reconstruction headers. It renders them inside a compact, swipeable **Interactive Carousel** so they never shrink, keeping the screen layout perfectly stable and highly readable.

---

## ✨ Features

*   **Real-time Instant Generation**: Regenerates the QR code on every single keystroke with a lightweight 50ms debounce.
*   **Zero Layout Shift Layout**: swaped DOM hierarchy and locked-height output containers (`328px` desktop, `312px` mobile) ensure that generating or removing QR codes never shifts the textarea under your fingers.
*   **Interactive Bulk Carousel**:
    *   **Centered Slide Canvas**: Keeps QR codes locked at a highly scannable size of `240px`.
    *   **Pill Controls**: Smooth left/right slide arrows with a bold `"QR N of TOTAL"` label.
    *   **Page Dots Tracking**: Dynamic dot paginators showing the active slide.
    *   **Swipe Touch Gestures**: Mobile users can swipe left or right on the canvas to browse codes.
    *   **Keyboard Arrow Navigation**: Arrow keys (`Left` / `Right`) instantly cycle slides on desktop when not typing.
*   **Dual Downloads**:
    *   **Download Current**: Export the active slide only.
    *   **Download All**: Sequentially export all chunked QRs numbered consecutively.
*   **CSS-Optimized Print Layout**: Launches window print using a hidden print-only stylesheet to re-render all chunked QRs side-by-side in a crisp grid on paper or PDF.
*   **Session History**: Stores your last 10 generated codes in a collapsible bottom tray using browser sessionStorage.
*   **Share via Link**: Encodes your text in a URL base64 hash (`#data=...`), enabling one-click link sharing that autoloads the QR on visit.
*   **Keyboard Shortcuts**: `Ctrl + S` downloads, `Ctrl + C` copies the active QR image to your clipboard, and `Ctrl + L` copies the shareable hash link.

---

## 🚀 Quick Start

QRSnap is built as a **zero-build static site**. It relies on high-performance relative paths and direct CDN deliveries. No compilers, builders, or installations are required!

### 1. Running Locally
Simply clone the repository and open `index.html` directly in any web browser!

Alternatively, launch a super-lightweight local HTTP server:

```bash
# Using Python 3
python3 -m http.server 8080

# Using Node (npx)
npx serve
```
Then navigate to `http://localhost:8080`.

---

## 🛠️ Architecture & Technologies

*   **Structure**: Pure HTML5 semantic elements with descriptive testing IDs.
*   **Styling**: Vanilla CSS3 custom properties (variables), slide transitions, and CSS `@media print` rules.
*   **Core Engine**: `qr-code-styling` (direct CDN) for rendering premium curved shapes.
*   **Swipe Engine**: Lightweight, dependency-free vanilla touch gesture listeners.
*   **Typography**: DM Sans + JetBrains Mono (monospaced capacity and labeling elements).
*   **Favicon**: Fast, lightweight inline SVG favicon to avoid standard browser 404s.

---

## 🌐 Publishing to GitHub Pages

Since QRSnap is purely static, it is perfectly tailored for **GitHub Pages** with zero setup:

1. Create a repository on GitHub.
2. Push your files to the `master` or `main` branch.
3. In your Repository Settings, scroll down to the **GitHub Pages** section.
4. Select your publishing source as the root `/` of your branch, and hit Save!

> [!NOTE]
> The project includes a `.nojekyll` file at the root. This is critical for GitHub Pages, telling the server to skip Jekyll processing and directly serve our raw folders and files.
