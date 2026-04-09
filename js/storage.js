// ============================================================
// Storage Module
// Uses localStorage for saving/loading ASCII art projects
// ============================================================

const Storage = (() => {
  const STORAGE_KEY = 'ascii_studio_projects';

  /**
   * Get all projects from localStorage.
   * @returns {Array}
   */
  function _getAll() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  /**
   * Persist projects array to localStorage.
   * @param {Array} projects
   */
  function _saveAll(projects) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  }

  /**
   * Save a new project or update an existing one.
   * @param {Object} project
   * @param {string} project.title
   * @param {string} project.asciiText
   * @param {Object} project.settings
   * @param {string} [project.id] - If provided, updates existing
   * @returns {{success: boolean, id: string}}
   */
  function saveProject(project) {
    const projects = _getAll();
    const now = new Date().toISOString();

    // Generate a small preview (first 25 lines, max 100 chars each)
    const lines = project.asciiText.split('\n').slice(0, 25);
    const preview = lines.map(l => l.substring(0, 100)).join('\n');

    if (project.id) {
      // Update existing
      const idx = projects.findIndex(p => p.id === project.id);
      if (idx !== -1) {
        projects[idx] = {
          ...projects[idx],
          title: project.title || 'Untitled',
          asciiText: project.asciiText,
          settings: project.settings || {},
          preview,
          updatedAt: now,
        };
        _saveAll(projects);
        return { success: true, id: project.id };
      }
    }

    // Create new
    const id = 'proj_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
    projects.unshift({
      id,
      title: project.title || 'Untitled',
      asciiText: project.asciiText,
      settings: project.settings || {},
      preview,
      createdAt: now,
      updatedAt: now,
    });

    _saveAll(projects);
    return { success: true, id };
  }

  /**
   * Load all projects.
   * @returns {{success: boolean, projects: Array}}
   */
  function loadProjects() {
    return { success: true, projects: _getAll() };
  }

  /**
   * Load a single project by ID.
   * @param {string} id
   * @returns {{success: boolean, project?: Object, error?: string}}
   */
  function loadProject(id) {
    const projects = _getAll();
    const project = projects.find(p => p.id === id);
    if (!project) return { success: false, error: 'Project not found.' };
    return { success: true, project };
  }

  /**
   * Delete a project by ID.
   * @param {string} id
   * @returns {{success: boolean}}
   */
  function deleteProject(id) {
    const projects = _getAll().filter(p => p.id !== id);
    _saveAll(projects);
    return { success: true };
  }

  return { saveProject, loadProjects, loadProject, deleteProject };
})();
