/* ============================================================
   TAKO — Expenses Module
   ============================================================ */

const Expenses = (() => {
  const escHtml = (s) => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

  const PLATFORMS = {
    Facebook:  { icon: '🔵', color: '#1877F2' },
    Instagram: { icon: '🟣', color: '#E1306C' },
    TikTok:    { icon: '⚫', color: '#010101' },
    WhatsApp:  { icon: '🟢', color: '#25D366' },
    Google:    { icon: '🔴', color: '#EA4335' },
    Outro:     { icon: '<i data-lucide="megaphone"></i>', color: '#888' }
  };

  const render = () => {
    const session = Auth.getSession();
    if (!session) return;
    const expenses = DB.getExpenses(session.userId);
    renderSummary(expenses);
    renderList(expenses);
  };

  const renderSummary = (expenses) => {
    const total = DB.sumAmount(expenses);
    const thisMonth = expenses.filter(e => {
      const d = new Date(); 
      const start = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
      return e.createdAt >= start;
    });
    const monthTotal = DB.sumAmount(thisMonth);

    const el = document.getElementById('exp-summary');
    if (el) el.innerHTML = `
      <div class="grid-2">
        <div class="stat-card">
          <div class="stat-icon"><i data-lucide="megaphone"></i></div>
          <div class="stat-label">Este Mês</div>
          <div class="stat-value">MZN ${App.formatMZN(monthTotal)}</div>
          <div class="stat-sub">${thisMonth.length} anúncio${thisMonth.length !== 1 ? 's' : ''}</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon"><i data-lucide="bar-chart-3"></i></div>
          <div class="stat-label">Total Gasto</div>
          <div class="stat-value">MZN ${App.formatMZN(total)}</div>
          <div class="stat-sub">${expenses.length} registos</div>
        </div>
      </div>`;
  };

  const renderList = (expenses) => {
    const container = document.getElementById('exp-list');
    if (!container) return;

    if (!expenses.length) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon"><i data-lucide="megaphone"></i></div>
          <div class="empty-title">Nenhum gasto registado</div>
          <div class="empty-desc">Registe os seus gastos com anúncios para acompanhar o retorno dos seus investimentos.</div>
        </div>`;
      return;
    }

    container.innerHTML = expenses.map(exp => {
      const p = PLATFORMS[exp.platform] || PLATFORMS.Outro;
      return `
        <div class="tx-item">
          <div class="exp-platform-icon">${p.icon}</div>
          <div class="tx-info">
            <div class="tx-name">${escHtml(exp.platform)}</div>
            <div class="tx-date">${escHtml(exp.description || '')} · ${App.relativeTime(exp.createdAt)}</div>
          </div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px;">
            <div class="tx-amount amount-red">-MZN ${App.formatMZN(exp.amount)}</div>
            <button class="btn btn-sm" style="padding:4px 10px;font-size:11px;background:rgba(220,50,50,0.1);color:#FF6B6B;border:1px solid rgba(220,50,50,0.2);border-radius:8px;"
              onclick="Expenses.deleteItem('${exp.id}')">Eliminar</button>
          </div>
        </div>`;
    }).join('');
  };

  const openModal = () => {
    document.getElementById('exp-platform').value = 'Facebook';
    document.getElementById('exp-amount').value = '';
    document.getElementById('exp-description').value = '';
    document.getElementById('modal-expense').classList.add('open');
  };

  const closeModal = () => document.getElementById('modal-expense').classList.remove('open');

  const saveExpense = () => {
    const session = Auth.getSession();
    const platform    = document.getElementById('exp-platform').value;
    const amount      = document.getElementById('exp-amount').value.trim();
    const description = document.getElementById('exp-description').value.trim();

    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      App.toast('Insira um valor válido.', 'error', '<i data-lucide="alert-triangle"></i>'); return;
    }

    DB.addExpense(session.userId, { platform, amount: parseFloat(amount), description });
    closeModal();
    render();
    Dashboard.render();
    App.toast(`Gasto de MZN ${App.formatMZN(amount)} em ${platform} registado!`, 'success', '<i data-lucide="megaphone"></i>');
  };

  const deleteItem = (id) => {
    if (!confirm('Eliminar este gasto?')) return;
    const session = Auth.getSession();
    DB.deleteExpense(session.userId, id);
    render();
    Dashboard.render();
    App.toast('Gasto eliminado.', 'info', '<i data-lucide="trash-2"></i>');
  };

  const init = () => {
    document.getElementById('btn-save-expense').addEventListener('click', saveExpense);
    document.getElementById('modal-expense').addEventListener('click', (e) => {
      if (e.target === document.getElementById('modal-expense')) closeModal();
    });
    document.querySelectorAll('.close-modal-expense').forEach(b => b.addEventListener('click', closeModal));
  };

  return { render, openModal, deleteItem, init };
})();
