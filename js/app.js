// ============================================================
// Main App Controller
// Coordinates views, events, and modules (no auth)
// ============================================================

const App = (() => {
  // State
  let currentView = 'hero';     // 'hero' | 'converter' | 'projects'
  let uploadedImage = null;      // HTMLImageElement
  let currentAscii = null;       // { text, colorData, width, height }
  let currentProjectId = null;   // If editing a saved project
  let currentSettings = {
    width: 120,
    charset: 'standard',
    invert: false,
    color: false,
  };

  // ── DOM References ──────────────────────────────────────
  const $ = (sel) => document.querySelector(sel);

  // Views
  const heroSection = $('#view-hero');
  const converterSection = $('#view-converter');
  const projectsSection = $('#view-projects');

  // Navbar
  const navProjectsBtn = $('#nav-projects-btn');
  const navConverterBtn = $('#nav-converter-btn');

  // Upload
  const uploadZone = $('#upload-zone');
  const uploadInput = $('#upload-input');
  const uploadContent = $('#upload-content');
  const imagePreviewContainer = $('#image-preview-container');
  const imagePreview = $('#image-preview');

  // Controls
  const widthSlider = $('#width-slider');
  const widthValue = $('#width-value');
  const charsetSelect = $('#charset-select');
  const invertToggle = $('#invert-toggle');
  const colorToggle = $('#color-toggle');
  const convertBtn = $('#convert-btn');

  // Output
  const asciiOutput = $('#ascii-output');
  const asciiPlaceholder = $('#ascii-placeholder');
  const outputToolbar = $('#output-toolbar');

  // Save
  const saveDialog = $('#save-dialog');
  const saveTitleInput = $('#save-title-input');
  const saveBtn = $('#save-confirm-btn');

  // Projects
  const projectsGrid = $('#projects-grid');

  // Toast container
  const toastContainer = $('#toast-container');

  // ── Initialize ──────────────────────────────────────────
  function init() {
    bindEvents();
    populateCharsets();
    startHeroAnimation();
  }

  // ── Event Binding ───────────────────────────────────────
  function bindEvents() {
    // --- Navigation ---
    navProjectsBtn.addEventListener('click', () => {
      showView('projects');
      loadProjectsList();
    });
    navConverterBtn.addEventListener('click', () => showView('converter'));

    // Hero CTA
    $('#hero-get-started').addEventListener('click', () => showView('converter'));

    // --- Upload ---
    uploadZone.addEventListener('click', () => uploadInput.click());
    uploadInput.addEventListener('change', handleFileSelect);
    uploadZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      uploadZone.classList.add('dragover');
    });
    uploadZone.addEventListener('dragleave', () => {
      uploadZone.classList.remove('dragover');
    });
    uploadZone.addEventListener('drop', (e) => {
      e.preventDefault();
      uploadZone.classList.remove('dragover');
      if (e.dataTransfer.files.length) {
        handleFile(e.dataTransfer.files[0]);
      }
    });

    // --- Controls ---
    widthSlider.addEventListener('input', (e) => {
      currentSettings.width = parseInt(e.target.value);
      widthValue.textContent = e.target.value;
      autoConvert();
    });
    charsetSelect.addEventListener('change', (e) => {
      currentSettings.charset = e.target.value;
      autoConvert();
    });
    invertToggle.addEventListener('change', (e) => {
      currentSettings.invert = e.target.checked;
      autoConvert();
    });
    colorToggle.addEventListener('change', (e) => {
      currentSettings.color = e.target.checked;
      autoConvert();
    });
    convertBtn.addEventListener('click', doConvert);

    // --- Output Toolbar ---
    $('#btn-copy').addEventListener('click', copyToClipboard);
    $('#btn-download-txt').addEventListener('click', downloadTxt);
    $('#btn-download-png').addEventListener('click', downloadPng);
    $('#btn-save-project').addEventListener('click', toggleSaveDialog);

    // --- Save Dialog ---
    saveBtn.addEventListener('click', handleSaveProject);
  }

  // ── View Routing ────────────────────────────────────────
  function showView(view) {
    currentView = view;
    heroSection.classList.add('hidden');
    converterSection.classList.add('hidden');
    projectsSection.classList.add('hidden');

    const target = view === 'hero' ? heroSection
      : view === 'converter' ? converterSection
      : projectsSection;

    target.classList.remove('hidden');
    target.classList.add('view-enter');

    // Clean up animation class
    setTimeout(() => target.classList.remove('view-enter'), 500);

    // Update nav active states
    navConverterBtn?.classList.toggle('active', view === 'converter');
    navProjectsBtn?.classList.toggle('active', view === 'projects');
  }

  // ── File Upload ─────────────────────────────────────────
  function handleFileSelect(e) {
    if (e.target.files.length) {
      handleFile(e.target.files[0]);
    }
  }

  function handleFile(file) {
    if (!file.type.startsWith('image/')) {
      showToast('Please upload an image file (PNG, JPG, WebP, etc.)', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        uploadedImage = img;
        showImagePreview(e.target.result);
        doConvert();
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  function showImagePreview(src) {
    uploadContent.classList.add('hidden');
    imagePreviewContainer.classList.remove('hidden');
    imagePreview.src = src;
  }

  // ── Conversion ──────────────────────────────────────────
  let convertTimeout = null;

  function autoConvert() {
    if (!uploadedImage) return;
    clearTimeout(convertTimeout);
    convertTimeout = setTimeout(doConvert, 150);
  }

  function doConvert() {
    if (!uploadedImage) {
      showToast('Upload an image first!', 'info');
      return;
    }

    const result = AsciiEngine.convert(uploadedImage, currentSettings);
    currentAscii = result;

    // Render output
    asciiPlaceholder.classList.add('hidden');
    outputToolbar.classList.remove('hidden');
    asciiOutput.classList.remove('hidden');

    if (currentSettings.color) {
      asciiOutput.innerHTML = AsciiEngine.renderColored(result.text, result.colorData);
      asciiOutput.classList.add('colored');
    } else {
      asciiOutput.textContent = result.text;
      asciiOutput.classList.remove('colored');
    }

    // Update font size based on width for better display
    const fontSize = Math.max(0.3, Math.min(0.6, 60 / currentSettings.width));
    asciiOutput.style.fontSize = `${fontSize}rem`;
  }

  // ── Export Functions ────────────────────────────────────
  function copyToClipboard() {
    if (!currentAscii) return;
    navigator.clipboard.writeText(currentAscii.text).then(() => {
      showToast('Copied to clipboard!', 'success');
    }).catch(() => {
      // Fallback
      const textarea = document.createElement('textarea');
      textarea.value = currentAscii.text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      textarea.remove();
      showToast('Copied to clipboard!', 'success');
    });
  }

  function downloadTxt() {
    if (!currentAscii) return;
    const blob = new Blob([currentAscii.text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ascii-art.txt';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded as TXT!', 'success');
  }

  function downloadPng() {
    if (!currentAscii) return;

    const exportCanvas = AsciiEngine.renderToCanvas(
      currentAscii.text,
      currentSettings.color ? currentAscii.colorData : null
    );

    const url = exportCanvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ascii-art.png';
    a.click();
    showToast('Downloaded as PNG!', 'success');
  }

  // ── Save Project ────────────────────────────────────────
  function toggleSaveDialog() {
    if (!currentAscii) {
      showToast('Nothing to save yet. Convert an image first!', 'info');
      return;
    }
    saveDialog.classList.toggle('visible');
    if (saveDialog.classList.contains('visible')) {
      saveTitleInput.focus();
    }
  }

  function handleSaveProject() {
    const title = saveTitleInput.value.trim();
    if (!title) {
      showToast('Please enter a project name.', 'error');
      return;
    }

    const result = Storage.saveProject({
      id: currentProjectId,
      title,
      asciiText: currentAscii.text,
      settings: { ...currentSettings },
    });

    if (result.success) {
      currentProjectId = result.id;
      saveDialog.classList.remove('visible');
      showToast('Project saved locally!', 'success');
    }
  }

  // ── Projects List ───────────────────────────────────────
  function loadProjectsList() {
    const result = Storage.loadProjects();

    if (result.projects.length === 0) {
      projectsGrid.innerHTML = `
        <div class="projects-empty">
          <div class="empty-icon">📁</div>
          <p>No saved projects yet. Go create some ASCII art!</p>
          <button class="btn btn-primary" onclick="App.showView('converter')">Start Creating</button>
        </div>`;
      return;
    }

    projectsGrid.innerHTML = result.projects.map(p => `
      <div class="project-card" data-id="${p.id}">
        <div class="project-card-preview">${escapeHtml(p.preview || p.asciiText?.substring(0, 500) || '')}</div>
        <div class="project-card-info">
          <div>
            <div class="project-card-title">${escapeHtml(p.title)}</div>
            <div class="project-card-date">${formatDate(p.updatedAt)}</div>
          </div>
          <div class="project-card-actions">
            <button class="btn btn-icon btn-ghost project-load-btn" data-id="${p.id}" title="Load">📂</button>
            <button class="btn btn-icon btn-danger project-delete-btn" data-id="${p.id}" title="Delete">🗑️</button>
          </div>
        </div>
      </div>
    `).join('');

    // Bind card events
    projectsGrid.querySelectorAll('.project-load-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        loadSavedProject(btn.dataset.id);
      });
    });

    projectsGrid.querySelectorAll('.project-delete-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteSavedProject(btn.dataset.id);
      });
    });

    projectsGrid.querySelectorAll('.project-card').forEach(card => {
      card.addEventListener('click', () => loadSavedProject(card.dataset.id));
    });
  }

  function loadSavedProject(id) {
    const result = Storage.loadProject(id);
    if (!result.success) {
      showToast(result.error, 'error');
      return;
    }

    const project = result.project;
    currentProjectId = project.id;
    currentAscii = { text: project.asciiText, colorData: null };

    // Restore settings
    if (project.settings) {
      currentSettings = { ...currentSettings, ...project.settings };
      widthSlider.value = currentSettings.width;
      widthValue.textContent = currentSettings.width;
      charsetSelect.value = currentSettings.charset;
      invertToggle.checked = currentSettings.invert;
      colorToggle.checked = currentSettings.color;
    }

    // Show in converter
    showView('converter');

    // Display ASCII
    asciiPlaceholder.classList.add('hidden');
    outputToolbar.classList.remove('hidden');
    asciiOutput.classList.remove('hidden');
    asciiOutput.textContent = project.asciiText;
    asciiOutput.classList.remove('colored');

    const fontSize = Math.max(0.3, Math.min(0.6, 60 / currentSettings.width));
    asciiOutput.style.fontSize = `${fontSize}rem`;

    saveTitleInput.value = project.title;
    showToast(`Loaded: ${project.title}`, 'info');
  }

  function deleteSavedProject(id) {
    if (!confirm('Delete this project? This cannot be undone.')) return;

    const result = Storage.deleteProject(id);
    if (result.success) {
      showToast('Project deleted.', 'success');
      loadProjectsList();
    }
  }

  // ── Charsets ────────────────────────────────────────────
  function populateCharsets() {
    const names = AsciiEngine.getCharsetNames();
    charsetSelect.innerHTML = names.map(name =>
      `<option value="${name}">${name.charAt(0).toUpperCase() + name.slice(1)}</option>`
    ).join('');
  }

  // ── Hero Animation ──────────────────────────────────────
  function startHeroAnimation() {
    const heroBg = $('#hero-ascii-bg');
    const heroDemo = $('#hero-demo-text');

    // Generate random ASCII for background
    const chars = '@#$%&*+=-:. ';
    let bgText = '';
    for (let i = 0; i < 60; i++) {
      for (let j = 0; j < 120; j++) {
        bgText += chars[Math.floor(Math.random() * chars.length)];
      }
      bgText += '\n';
    }
    if (heroBg) heroBg.textContent = bgText;

    // Typing animation for demo
    const demoArt = `
    ╔══════════════════════════════╗
    ║   ____  ____  ____  ____    ║
    ║  |    ||    ||    ||    |   ║
    ║  |  A ||  S ||  C ||  I |  ║
    ║  |    ||    ||    ||    |   ║
    ║  |____||____||____||____|   ║
    ║                              ║
    ║  Transform your images into  ║
    ║  stunning ASCII artwork ✨   ║
    ╚══════════════════════════════╝`.trim();

    if (heroDemo) {
      let idx = 0;
      heroDemo.textContent = '';
      const typeInterval = setInterval(() => {
        if (idx < demoArt.length) {
          heroDemo.textContent += demoArt[idx];
          idx++;
        } else {
          clearInterval(typeInterval);
        }
      }, 15);
    }
  }

  // ── Toast Notifications ─────────────────────────────────
  function showToast(message, type = 'info') {
    const icons = { success: '✓', error: '✕', info: 'ℹ' };
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span class="toast-icon">${icons[type]}</span>${escapeHtml(message)}`;
    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'slideOutRight 0.3s ease forwards';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  // ── Utilities ───────────────────────────────────────────
  function escapeHtml(str) {
    if (!str) return '';
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
    return str.replace(/[&<>"']/g, c => map[c]);
  }

  function formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric'
    });
  }

  // ── Public API ──────────────────────────────────────────
  return { init, showView };
})();

// Boot
document.addEventListener('DOMContentLoaded', App.init);
