const _SUPABASE_URL = 'https://dgcvibixbvtwqvteenil.supabase.co';
const _SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRnY3ZpYml4YnZ0d3F2dGVlbmlsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQwOTgwMjYsImV4cCI6MjA5OTY3NDAyNn0.yMkZoDfl4kbLs4ZVUgJxn3iX2PaqU51DBZl-I2huR-A';
const _sb = window.supabase.createClient(_SUPABASE_URL, _SUPABASE_ANON_KEY);

let allProjects = [];
let filteredProjects = [];
let editingProjectId = null;
let isSaving = false;
let confirmCallback = null;

const $ = (id) => document.getElementById(id);

const loginPage = $('login-page');
const dashboardPage = $('dashboard-page');
const loginForm = $('login-form');
const loginError = $('login-error');
const loginBtn = $('login-btn');
const adminEmailEl = $('admin-email');
const userAvatar = $('user-avatar');
const logoutBtn = $('logout-btn');
const projectsList = $('projects-list');
const emptyState = $('empty-state');
const addBtn = $('add-project-btn');
const modal = $('project-modal');
const modalClose = $('modal-close');
const modalTitle = $('modal-title');
const projectForm = $('project-form');
const cancelBtn = $('cancel-btn');
const saveBtn = $('save-btn');
const imageInput = $('p-image');
const imageUrlInput = $('p-image-url');
const imagePreview = $('image-preview');
const dropZone = $('drop-zone');
const searchInput = $('search-input');
const confirmModal = $('confirm-modal');
const confirmOk = $('confirm-ok');
const confirmCancel = $('confirm-cancel');
const confirmMessage = $('confirm-message');
const togglePassword = $('toggle-password');

// ============== TOAST ==============
function showToast(type, title, message) {
    const container = $('toast-container');
    const icons = {
        success: 'bx-check-circle',
        error: 'bx-error-circle',
        info: 'bx-info-circle'
    };

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <i class='bx ${icons[type]}'></i>
        <div class="toast-content">
            <div class="toast-title">${title}</div>
            ${message ? `<div class="toast-message">${message}</div>` : ''}
        </div>
        <button class="toast-close" aria-label="Close">
            <i class='bx bx-x'></i>
        </button>
    `;

    const close = () => {
        toast.classList.add('toast-out');
        setTimeout(() => toast.remove(), 300);
    };

    toast.querySelector('.toast-close').addEventListener('click', close);
    setTimeout(close, 4000);

    container.appendChild(toast);
}

// ============== CONFIRM MODAL ==============
function showConfirm(message, onConfirm) {
    confirmMessage.textContent = message;
    confirmCallback = onConfirm;
    confirmModal.style.display = 'flex';
}

confirmOk.addEventListener('click', async () => {
    confirmModal.style.display = 'none';
    if (confirmCallback) {
        const cb = confirmCallback;
        confirmCallback = null;
        await cb();
    }
});

confirmCancel.addEventListener('click', () => {
    confirmModal.style.display = 'none';
    confirmCallback = null;
});

confirmModal.querySelector('.modal-backdrop').addEventListener('click', () => {
    confirmModal.style.display = 'none';
    confirmCallback = null;
});

// ============== AUTH ==============
async function checkSession() {
    const { data: { session } } = await _sb.auth.getSession();
    if (session) showDashboard(session.user);
}

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.textContent = '';

    const email = $('email').value;
    const password = $('password').value;
    const originalContent = loginBtn.innerHTML;
    loginBtn.disabled = true;
    loginBtn.innerHTML = '<div class="spinner"></div>';

    const { data, error } = await _sb.auth.signInWithPassword({ email, password });

    if (error) {
        loginBtn.innerHTML = originalContent;
        loginBtn.disabled = false;
        loginError.textContent = error.message === 'Invalid login credentials'
            ? 'Wrong email or password'
            : error.message;
        return;
    }

    showDashboard(data.user);
});

logoutBtn.addEventListener('click', async () => {
    await _sb.auth.signOut();
    showLogin();
});

// Toggle password visibility
togglePassword.addEventListener('click', () => {
    const input = $('password');
    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';
    togglePassword.querySelector('i').className = isPassword ? 'bx bx-show' : 'bx bx-hide';
});

function showDashboard(user) {
    loginPage.style.display = 'none';
    dashboardPage.style.display = 'block';
    const email = user.email || 'admin';
    adminEmailEl.textContent = email;
    userAvatar.textContent = email[0].toUpperCase();
    loadProjects();
}

function showLogin() {
    loginPage.style.display = 'flex';
    dashboardPage.style.display = 'none';
    $('email').value = '';
    $('password').value = '';
    loginError.textContent = '';
}

// ============== PROJECTS ==============
async function loadProjects() {
    projectsList.innerHTML = `
        <div class="loading-state">
            <div class="spinner"></div>
            <p>Loading projects...</p>
        </div>`;
    emptyState.style.display = 'none';

    const { data, error } = await _sb
        .from('projects')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        projectsList.innerHTML = '';
        showToast('error', 'Load failed', error.message);
        return;
    }

    allProjects = data || [];
    applyFilters();
    updateStats();
}

function updateStats() {
    $('stat-total').textContent = allProjects.length;
    $('stat-active').textContent = allProjects.filter(p => p.is_active).length;
    if (allProjects.length > 0) {
        const latest = new Date(allProjects[0].created_at);
        $('stat-latest').textContent = latest.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } else {
        $('stat-latest').textContent = '-';
    }
}

function applyFilters() {
    const search = (searchInput.value || '').toLowerCase().trim();
    filteredProjects = search
        ? allProjects.filter(p =>
            (p.title || '').toLowerCase().includes(search) ||
            (p.description || '').toLowerCase().includes(search) ||
            (p.company || '').toLowerCase().includes(search)
        )
        : allProjects;

    $('projects-count').textContent = `${filteredProjects.length} item${filteredProjects.length !== 1 ? 's' : ''}`;
    renderProjects();
}

function renderProjects() {
    if (filteredProjects.length === 0) {
        projectsList.innerHTML = '';
        emptyState.style.display = 'block';
        return;
    }

    emptyState.style.display = 'none';
    projectsList.innerHTML = filteredProjects.map(project => {
        const date = new Date(project.created_at);
        const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        const safeTitle = escapeHtml(project.title);
        const safeDesc = escapeHtml(project.description);
        const safeCompany = escapeHtml(project.company || '');

        return `
            <div class="project-card" data-id="${project.id}">
                <div class="project-image">
                    <img src="${project.image_url}" alt="${safeTitle}" loading="lazy" onerror="this.src='https://placehold.co/400x250/0f172a/38bdf8?text=No+Image'">
                </div>
                <div class="project-content">
                    ${safeCompany ? `<span class="company-tag"><i class='bx bx-buildings'></i> ${safeCompany}</span>` : ''}
                    <h3>${safeTitle}</h3>
                    <p>${safeDesc}</p>
                    <div class="project-actions">
                        <button class="action-btn edit-btn" onclick="window.__editProject(${project.id})">
                            <i class='bx bx-edit'></i> Edit
                        </button>
                        <button class="action-btn delete-btn" onclick="window.__deleteProject(${project.id})">
                            <i class='bx bx-trash'></i> Delete
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function escapeHtml(s) {
    if (s == null) return '';
    return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

searchInput.addEventListener('input', applyFilters);

// ============== MODAL ==============
addBtn.addEventListener('click', () => openModal());
modalClose.addEventListener('click', closeModal);
cancelBtn.addEventListener('click', closeModal);
modal.querySelector('.modal-backdrop').addEventListener('click', closeModal);

function openModal(project = null) {
    editingProjectId = project ? project.id : null;
    modalTitle.querySelector('span').textContent = project ? 'Edit Project' : 'Add Project';
    modalTitle.querySelector('i').className = project ? 'bx bx-edit' : 'bx bx-plus-circle';

    $('p-title').value = project ? project.title : '';
    $('p-company').value = project ? project.company : '';
    $('p-description').value = project ? project.description : '';
    $('p-url').value = project ? project.project_url : '';
    imageUrlInput.value = project ? project.image_url : '';
    imageInput.value = '';

    if (project && project.image_url) {
        imagePreview.innerHTML = `<img src="${escapeHtml(project.image_url)}" alt="preview">`;
        dropZone.classList.add('has-image');
    } else {
        imagePreview.innerHTML = '';
        dropZone.classList.remove('has-image');
    }

    modal.style.display = 'flex';
    setTimeout(() => $('p-title').focus(), 100);
}

function closeModal() {
    modal.style.display = 'none';
    editingProjectId = null;
    isSaving = false;
    resetSaveButton();
}

function resetSaveButton() {
    saveBtn.disabled = false;
    saveBtn.innerHTML = '<i class="bx bx-save"></i><span>Save Project</span>';
}

// ============== IMAGE HANDLING ==============
dropZone.addEventListener('click', () => imageInput.click());

imageInput.addEventListener('change', () => {
    const file = imageInput.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            imagePreview.innerHTML = `<img src="${e.target.result}" alt="preview">`;
            dropZone.classList.add('has-image');
        };
        reader.readAsDataURL(file);
        imageUrlInput.value = '';
    }
});

imageUrlInput.addEventListener('input', () => {
    const url = imageUrlInput.value.trim();
    if (url) {
        imagePreview.innerHTML = `<img src="${escapeHtml(url)}" alt="preview" onerror="this.parentElement.innerHTML='<small style=\\'color:#f87171\\'>Invalid image URL</small>'; this.parentElement.parentElement.classList.remove('has-image');">`;
        dropZone.classList.add('has-image');
        imageInput.value = '';
    } else if (!imageInput.files[0]) {
        imagePreview.innerHTML = '';
        dropZone.classList.remove('has-image');
    }
});

// ============== SAVE ==============
projectForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isSaving) return;
    isSaving = true;

    saveBtn.disabled = true;
    saveBtn.innerHTML = '<div class="btn-spinner"></div><span>Saving...</span>';

    const title = $('p-title').value.trim();
    const company = $('p-company').value.trim();
    const description = $('p-description').value.trim();
    const projectUrl = $('p-url').value.trim();

    let imageUrl = imageUrlInput.value.trim();

    const file = imageInput.files[0];
    if (file) {
        const fileExt = file.name.split('.').pop().toLowerCase();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
        const { error: uploadError } = await _sb.storage
            .from('project-images')
            .upload(fileName, file);

        if (uploadError) {
            showToast('error', 'Upload failed', uploadError.message);
            isSaving = false;
            resetSaveButton();
            return;
        }

        const { data: { publicUrl } } = _sb.storage
            .from('project-images')
            .getPublicUrl(fileName);

        imageUrl = publicUrl;
    }

    if (!imageUrl) {
        showToast('error', 'Image required', 'Please upload an image or paste a URL');
        isSaving = false;
        resetSaveButton();
        return;
    }

    const projectData = {
        title,
        company,
        description,
        project_url: projectUrl,
        image_url: imageUrl,
    };

    let error = null;

    if (editingProjectId) {
        const result = await _sb
            .from('projects')
            .update(projectData)
            .eq('id', editingProjectId);
        error = result.error;
    } else {
        const result = await _sb
            .from('projects')
            .insert([projectData]);
        error = result.error;
    }

    if (error) {
        showToast('error', editingProjectId ? 'Update failed' : 'Add failed', error.message);
        isSaving = false;
        resetSaveButton();
        return;
    }

    showToast('success', editingProjectId ? 'Updated' : 'Added', `"${title}" has been ${editingProjectId ? 'updated' : 'added'} successfully`);
    closeModal();
    await loadProjects();
});

// ============== DELETE & EDIT (GLOBAL) ==============
window.__deleteProject = async (id) => {
    const project = allProjects.find(p => p.id === id);
    const name = project ? project.title : 'this project';

    showConfirm(`"${name}" will be permanently deleted.`, async () => {
        const { error } = await _sb
            .from('projects')
            .delete()
            .eq('id', id);

        if (error) {
            showToast('error', 'Delete failed', error.message);
            return;
        }

        showToast('success', 'Deleted', `"${name}" has been removed`);
        await loadProjects();
    });
};

window.__editProject = async (id) => {
    const project = allProjects.find(p => p.id === id);
    if (!project) {
        showToast('error', 'Not found', 'Project not found');
        return;
    }
    openModal(project);
};

// ============== INIT ==============
checkSession();

// Listen for auth state changes
_sb.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT') {
        showLogin();
    }
});
