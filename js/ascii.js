// ============================================================
// ASCII Art Conversion Engine
// Converts images to ASCII art using the Canvas API
// ============================================================

const AsciiEngine = (() => {
  // Character sets ordered from lightest to darkest
  const CHARSETS = {
    standard: ' .\'`^",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$',
    simple: ' .:-=+*#%@',
    blocks: ' ░▒▓█',
    minimal: ' .*#@',
    detailed: ' .`-_\':,;^=+/"|)\\<>)iv%xclrs{*}I?!][1tfjraeounzXYUJCLQOZmwqpdbkhaoMW&8%B@$',
  };

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  /**
   * Convert an image to ASCII art.
   * @param {HTMLImageElement} image - The loaded image element
   * @param {Object} options
   * @param {number} options.width - Number of characters per line (50-300)
   * @param {string} options.charset - Key from CHARSETS or custom string
   * @param {boolean} options.invert - Invert brightness mapping
   * @param {boolean} options.color - Return color data
   * @returns {{ text: string, colorData: Array<Array<{r,g,b}>>|null }}
   */
  function convert(image, options = {}) {
    const {
      width = 120,
      charset = 'standard',
      invert = false,
      color = false,
    } = options;

    const chars = CHARSETS[charset] || CHARSETS.standard;
    const charLen = chars.length;

    // Calculate dimensions - ASCII chars are roughly 2x taller than wide
    const aspectRatio = image.height / image.width;
    const charHeight = Math.round(width * aspectRatio * 0.45);

    // Set canvas to character grid size
    canvas.width = width;
    canvas.height = charHeight;

    // Draw scaled image
    ctx.drawImage(image, 0, 0, width, charHeight);

    // Get pixel data
    const imageData = ctx.getImageData(0, 0, width, charHeight);
    const pixels = imageData.data;

    let asciiLines = [];
    let colorData = color ? [] : null;

    for (let y = 0; y < charHeight; y++) {
      let line = '';
      let colorLine = color ? [] : null;

      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        const r = pixels[idx];
        const g = pixels[idx + 1];
        const b = pixels[idx + 2];
        const a = pixels[idx + 3];

        // Calculate brightness (luminance formula)
        let brightness = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

        // Handle transparency
        if (a < 128) brightness = invert ? 1 : 0;

        // Invert if needed
        if (invert) brightness = 1 - brightness;

        // Map brightness to character
        const charIdx = Math.floor(brightness * (charLen - 1));
        line += chars[Math.min(charIdx, charLen - 1)];

        if (color && a >= 128) {
          colorLine.push({ r, g, b });
        } else if (color) {
          colorLine.push(null);
        }
      }

      asciiLines.push(line);
      if (color) colorData.push(colorLine);
    }

    return {
      text: asciiLines.join('\n'),
      colorData,
      width,
      height: charHeight,
    };
  }

  /**
   * Render colored ASCII art as HTML spans.
   * @param {string} text - The ASCII text
   * @param {Array} colorData - 2D array of {r,g,b} objects
   * @returns {string} HTML string
   */
  function renderColored(text, colorData) {
    if (!colorData) return escapeHtml(text);

    const lines = text.split('\n');
    let html = '';

    for (let y = 0; y < lines.length; y++) {
      for (let x = 0; x < lines[y].length; x++) {
        const char = lines[y][x];
        const c = colorData[y] && colorData[y][x];

        if (c && char !== ' ') {
          html += `<span style="color:rgb(${c.r},${c.g},${c.b})">${escapeHtml(char)}</span>`;
        } else {
          html += escapeHtml(char);
        }
      }
      html += '\n';
    }

    return html;
  }

  /**
   * Render ASCII art to a canvas for PNG export.
   * @param {string} text - ASCII text
   * @param {Array|null} colorData - optional color data
   * @param {Object} opts
   * @returns {HTMLCanvasElement}
   */
  function renderToCanvas(text, colorData = null, opts = {}) {
    const {
      fontSize = 6,
      fontFamily = 'JetBrains Mono, monospace',
      bgColor = '#07070d',
      fgColor = '#00e5ff',
      padding = 20,
    } = opts;

    const lines = text.split('\n');
    const exportCanvas = document.createElement('canvas');
    const exportCtx = exportCanvas.getContext('2d');

    exportCtx.font = `${fontSize}px ${fontFamily}`;
    const charWidth = exportCtx.measureText('M').width;
    const lineHeight = fontSize * 1.15;

    const maxLineLen = Math.max(...lines.map(l => l.length));
    exportCanvas.width = Math.ceil(maxLineLen * charWidth) + padding * 2;
    exportCanvas.height = Math.ceil(lines.length * lineHeight) + padding * 2;

    // Background
    exportCtx.fillStyle = bgColor;
    exportCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

    // Text
    exportCtx.font = `${fontSize}px ${fontFamily}`;
    exportCtx.textBaseline = 'top';

    for (let y = 0; y < lines.length; y++) {
      for (let x = 0; x < lines[y].length; x++) {
        const char = lines[y][x];
        if (char === ' ') continue;

        if (colorData && colorData[y] && colorData[y][x]) {
          const c = colorData[y][x];
          exportCtx.fillStyle = `rgb(${c.r},${c.g},${c.b})`;
        } else {
          exportCtx.fillStyle = fgColor;
        }

        exportCtx.fillText(char, padding + x * charWidth, padding + y * lineHeight);
      }
    }

    return exportCanvas;
  }

  function escapeHtml(str) {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
    return str.replace(/[&<>"']/g, c => map[c]);
  }

  function getCharsetNames() {
    return Object.keys(CHARSETS);
  }

  return { convert, renderColored, renderToCanvas, getCharsetNames, CHARSETS };
})();
