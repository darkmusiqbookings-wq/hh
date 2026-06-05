/* ============================================================
   TAKO — SPA Router & App Shell
   ============================================================ */

const App = (() => {
  const routes = ['auth', 'dashboard', 'sales', 'expenses', 'notifications', 'settings'];
  let currentPage = null;

  /* ── Utility: Icons ── */
  const updateIcons = () => {
    if (window.lucide && window.lucide.createIcons) {
      window.lucide.createIcons();
    }
  };

  /* ── Utility: Toast ── */
  const toast = (msg, type = 'info', iconName = 'info') => {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    // If it's a known emoji string, keep it, otherwise wrap in lucide tag
    const isEmoji = /[\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD10-\uDDFF]/.test(iconName);
    const iconHtml = isEmoji ? iconName : `<i data-lucide="${iconName}"></i>`;
    
    el.innerHTML = `<span class="toast-icon">${iconHtml}</span><span>${msg}</span>`;
    container.appendChild(el);
    updateIcons();
    setTimeout(() => el.remove(), 3200);
  };

  /* ── Utility: In-App Notification ── */
  const notify = (title, body, iconName = 'bell') => {
    const container = document.getElementById('in-app-notification-container');
    if (!container) return;
    
    const el = document.createElement('div');
    el.className = 'in-app-notification';
    el.style.pointerEvents = 'auto';
    el.innerHTML = `
      <div class="notif-icon"><i data-lucide="${iconName}"></i></div>
      <div class="notif-content">
        <div class="notif-title">${title}</div>
        <div class="notif-body">${body}</div>
      </div>
    `;
    
    try {
      const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
      audio.volume = 0.5;
      audio.play().catch(() => {});
    } catch (e) {}

    container.appendChild(el);
    updateIcons();
    
    // Animate in
    requestAnimationFrame(() => {
      setTimeout(() => el.classList.add('show'), 10);
    });
    
    el.addEventListener('click', () => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 300);
    });

    setTimeout(() => {
      if (el.parentNode) {
        el.classList.remove('show');
        setTimeout(() => el.remove(), 300);
      }
    }, 5000);
  };

  /* ── Utility: Format currency ── */
  const formatMZN = (val) => {
    const n = parseFloat(val) || 0;
    return new Intl.NumberFormat('pt-MZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
  };

  /* ── Utility: Format date ── */
  const formatDate = (ts) => {
    const d = new Date(ts);
    return d.toLocaleDateString('pt-MZ', { day: '2-digit', month: 'short', year: 'numeric' });
  };
  const formatTime = (ts) => {
    const d = new Date(ts);
    return d.toLocaleTimeString('pt-MZ', { hour: '2-digit', minute: '2-digit' });
  };
  const formatDateTime = (ts) => `${formatDate(ts)} · ${formatTime(ts)}`;

  /* ── Utility: Relative time ── */
  const relativeTime = (ts) => {
    const diff = Date.now() - ts;
    const m = Math.floor(diff / 60000);
    if (m < 1) return 'agora mesmo';
    if (m < 60) return `há ${m}min`;
    const h = Math.floor(m / 60);
    if (h < 24) return `há ${h}h`;
    const days = Math.floor(h / 24);
    if (days === 1) return 'ontem';
    if (days < 7) return `há ${days} dias`;
    return formatDate(ts);
  };

  /* ── Navigate ── */
  const navigate = (page) => {
    if (!routes.includes(page)) return;

    const isAuth = Auth.isLoggedIn();
    if (page !== 'auth' && !isAuth) { navigate('auth'); return; }
    if (page === 'auth' && isAuth) { navigate('dashboard'); return; }

    // Hide all pages
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    // Show target
    const target = document.getElementById(`page-${page}`);
    if (target) target.classList.add('active');

    // Update nav
    document.querySelectorAll('.nav-item').forEach(n => {
      n.classList.toggle('active', n.dataset.page === page);
    });

    // Update header
    const header = document.getElementById('app-header');
    const authPage = page === 'auth';
    header.style.display = authPage ? 'none' : '';
    document.querySelector('.bottom-nav').style.display = authPage ? 'none' : '';

    currentPage = page;

    // Call page-specific render
    switch(page) {
      case 'dashboard':     Dashboard.render(); break;
      case 'sales':         Sales.render(); break;
      case 'expenses':      Expenses.render(); break;
      case 'notifications': NotifPage.render(); break;
      case 'settings':      Settings.render(); break;
      case 'auth':          AuthPage.render(); break;
    }

    updateIcons();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /* ── FAB Speed Dial ── */
  let fabOpen = false;
  const initFab = () => {
    const fab = document.getElementById('fab-btn');
    const overlay = document.getElementById('fab-overlay');
    const menu = document.getElementById('fab-menu');

    const toggleFab = () => {
      fabOpen = !fabOpen;
      overlay.classList.toggle('open', fabOpen);
      menu.classList.toggle('open', fabOpen);
      fab.textContent = fabOpen ? '✕' : '+';
      fab.style.transform = fabOpen ? 'rotate(45deg)' : '';
    };

    fab.addEventListener('click', (e) => { e.stopPropagation(); toggleFab(); });
    overlay.addEventListener('click', () => { if (fabOpen) toggleFab(); });

    document.querySelectorAll('.fab-menu-item').forEach(item => {
      item.addEventListener('click', () => {
        const action = item.dataset.action;
        toggleFab();
        setTimeout(() => {
          if (action === 'sale') Sales.openModal();
          else if (action === 'expense') Expenses.openModal();
          else if (action === 'product') Sales.openProductModal();
          else if (action === 'notif') navigate('notifications');
        }, 150);
      });
    });
  };

  /* ── Boot ── */
  const init = () => {
    
    // Register SW
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    // Theme
    const session = Auth.getSession();
    const theme = session?.theme || DB.getSettings(session?.userId || '')?.theme || 'dark';
    Auth.applyTheme(theme);

    // Nav items
    document.querySelectorAll('.nav-item[data-page]').forEach(n => {
      n.addEventListener('click', () => navigate(n.dataset.page));
    });

    // FAB
    initFab();

    // Splash → route
    setTimeout(() => {
      document.getElementById('splash').classList.add('hidden');
      navigate(Auth.isLoggedIn() ? 'dashboard' : 'auth');
    }, 1600);

    // Notification permission
    if ('Notification' in window && Notification.permission === 'default') {
      setTimeout(() => Notification.requestPermission(), 3000);
    }
  };

  return { init, navigate, toast, formatMZN, formatDate, formatDateTime, relativeTime, formatTime, updateIcons };
})();

/* ── Auth Page ── */
const AuthPage = (() => {
  let rendered = false;

  const render = () => {
    if (rendered) return;
    rendered = true;

    // Tabs
    document.querySelectorAll('.auth-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.auth-form-panel').forEach(p => p.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById(`panel-${tab.dataset.tab}`).classList.add('active');
        document.getElementById('auth-error').classList.remove('show');
      });
    });

    // Toggle password visibility
    document.querySelectorAll('.input-password-toggle').forEach(btn => {
      btn.addEventListener('click', () => {
        const input = btn.previousElementSibling;
        if (input.type === 'password') { input.type = 'text'; btn.textContent = '<i data-lucide="eye-off"></i>'; }
        else { input.type = 'password'; btn.textContent = '<i data-lucide="eye"></i>'; }
      });
    });

    // Login form
    document.getElementById('btn-login').addEventListener('click', () => {
      const email = document.getElementById('login-email').value;
      const pass  = document.getElementById('login-password').value;
      if (!email || !pass) { showError('Preencha todos os campos.'); return; }
      const result = Auth.login(email, pass);
      if (result.ok) App.navigate('dashboard');
      else showError(result.msg);
    });

    // Register form
    document.getElementById('btn-register').addEventListener('click', () => {
      const name  = document.getElementById('reg-name').value.trim();
      const phone = document.getElementById('reg-phone').value.trim();
      const email = document.getElementById('reg-email').value.trim();
      const pass  = document.getElementById('reg-password').value;
      const pass2 = document.getElementById('reg-password2').value;
      if (!name || !email || !pass) { showError('Preencha todos os campos obrigatórios.'); return; }
      if (pass !== pass2) { showError('As senhas não coincidem.'); return; }
      if (pass.length < 6) { showError('A senha deve ter pelo menos 6 caracteres.'); return; }
      const result = Auth.register(email, name, phone, pass);
      if (result.ok) App.navigate('dashboard');
      else showError(result.msg);
    });

    // Enter key support
    ['login-email','login-password'].forEach(id => {
      document.getElementById(id)?.addEventListener('keydown', e => {
        if (e.key === 'Enter') document.getElementById('btn-login').click();
      });
    });
  };

  const showError = (msg) => {
    const el = document.getElementById('auth-error');
    el.querySelector('.auth-error-msg').textContent = msg;
    el.classList.add('show');
  };

  return { render };
})();

document.addEventListener('DOMContentLoaded', App.init);
