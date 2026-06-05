/* ============================================================
   TAKO — Settings Module
   ============================================================ */

const Settings = (() => {

  const render = () => {
    const session = Auth.getSession();
    if (!session) return;

    // Avatar initials
    const initials = session.name.split(' ').map(w => w[0]).slice(0,2).join('').toUpperCase();
    document.getElementById('settings-avatar').textContent = initials;
    document.getElementById('settings-name').textContent   = session.name;
    document.getElementById('settings-email').textContent  = session.email;
    document.getElementById('settings-phone').textContent  = session.phone || 'Não definido';

    // Theme toggle
    const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
    document.getElementById('theme-toggle').checked = !isDark;

    // Generate Card feature only above 10K MZN
    const sales = DB.getSales(session.userId) || [];
    const total = sales.reduce((sum, s) => sum + (parseFloat(s.amount) || 0), 0);
    const btnGenCard = document.getElementById('settings-generate-card');
    if (btnGenCard) {
      btnGenCard.style.display = 'flex';
    }
  };

  const init = () => {
    // Theme toggle
    document.getElementById('theme-toggle').addEventListener('change', (e) => {
      const theme = e.target.checked ? 'light' : 'dark';
      Auth.applyTheme(theme);
      Auth.updateSession({ theme });
      App.toast(`Modo ${theme === 'light' ? 'claro' : 'escuro'} activado.`, 'info', theme === 'light' ? '☀️' : '🌙');
      Settings.render();
      Dashboard.render();
    });

    // Edit profile
    document.getElementById('btn-edit-profile').addEventListener('click', () => {
      const session = Auth.getSession();
      const name = prompt('Novo nome:', session.name);
      if (!name?.trim()) return;
      const phone = prompt('Telefone:', session.phone || '');
      Auth.updateSession({ name: name.trim(), phone: phone?.trim() || session.phone });
      render();
      App.toast('Perfil actualizado!', 'success', '<i data-lucide="check"></i>');
    });

    // Export
    document.getElementById('btn-export').addEventListener('click', () => {
      const session = Auth.getSession();
      const data = {
        exportedAt: new Date().toISOString(),
        user: { name: session.name, email: session.email },
        sales: DB.getSales(session.userId),
        expenses: DB.getExpenses(session.userId)
      };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url;
      a.download = `tako-relatorio-${Date.now()}.json`; a.click();
      URL.revokeObjectURL(url);
      App.toast('Relatório exportado!', 'success', '<i data-lucide="bar-chart-3"></i>');
    });

    // Notifications permission
    document.getElementById('btn-notif-permission').addEventListener('click', async () => {
      if (!('Notification' in window)) { App.toast('Notificações não suportadas.', 'error', '<i data-lucide="alert-triangle"></i>'); return; }
      const perm = await Notification.requestPermission();
      App.toast(
        perm === 'granted' ? 'Notificações activadas!' : 'Permissão negada.',
        perm === 'granted' ? 'success' : 'error',
        perm === 'granted' ? '<i data-lucide="bell"></i>' : '🔕'
      );
    });

    // PWA install
    document.getElementById('btn-install').addEventListener('click', async () => {
      if (!window.globalDeferredPrompt) {
        App.toast('Para instalar: use "Adicionar à ecrã inicial" no seu browser.', 'info', '<i data-lucide="smartphone-charging"></i>');
        return;
      }
      window.globalDeferredPrompt.prompt();
      const { outcome } = await window.globalDeferredPrompt.userChoice;
      if (outcome === 'accepted') App.toast('App instalado com sucesso!', 'success', '<i data-lucide="smartphone-charging"></i>');
      window.globalDeferredPrompt = null;
      document.getElementById('btn-install').style.display = 'none';
    });

    // Logout
    document.getElementById('btn-logout').addEventListener('click', () => {
      if (confirm('Tem a certeza que deseja sair?')) Auth.logout();
    });
  };

  return { render, init };
})();
