// toggle icon navbar
let menulcon = document.querySelector('#menu-icon');
let navbar = document.querySelector('.navbar');

menulcon.onclick = () => {
    menulcon.classList.toggle('bx-x');
    navbar.classList.toggle('active');
}

// scroll sections
let sections = document.querySelectorAll('section');
let navlinks = document.querySelectorAll('header nav a');

window.onscroll = () => {
    sections.forEach(sec => {
        let top = window.scrollY;
        let offset = sec.offsetTop;
        let height = sec.offsetHeight;
        let id = sec.getAttribute('id');

        if(top >= offset && top < offset + height) {
            navlinks.forEach(links => {
                links.classList.remove('active');
                document.querySelector('header nav a[href*=' + id + ']').classList.add('active');
            });
        }
    });

    let header = document.querySelector('header');

    header.classList.toggle('sticky', window,scrollY > 100);

menulcon.classList.remove('bx-x');
navbar.classList.remove('active');
}

// ============== SUPABASE PROJECTS ==============
const _SUPABASE_URL = 'https://dgcvibixbvtwqvteenil.supabase.co';
const _SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRnY3ZpYml4YnZ0d3F2dGVlbmlsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQwOTgwMjYsImV4cCI6MjA5OTY3NDAyNn0.yMkZoDfl4kbLs4ZVUgJxn3iX2PaqU51DBZl-I2huR-A';
const _sb = window.supabase.createClient(_SUPABASE_URL, _SUPABASE_ANON_KEY);

async function loadSupabaseProjects() {
  try {
    const { data, error } = await _sb
      .from('projects')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: true });

    if (error) throw error;
    if (!data || data.length === 0) return;

    const container = document.querySelector('.Projects-container');
    if (!container) return;

    data.forEach(project => {
      const html = `
        <div class="Projects-box">
          <img src="${project.image_url}" alt="${project.title}">
          <div class="Projects-layer">
            <h4>${project.title}</h4>
            <p>${project.description}</p>
            <a href="${project.project_url}" target="_blank"><i class='bx bx-link-external'></i></a>
          </div>
        </div>
      `;
      container.insertAdjacentHTML('afterbegin', html);
    });
  } catch (err) {
    console.warn('Supabase projects load skipped:', err.message);
  }
}

document.addEventListener('DOMContentLoaded', loadSupabaseProjects);

const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();
