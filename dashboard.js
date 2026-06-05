/* ============================================================
   TAKO — Dashboard Module
   ============================================================ */

const Dashboard = (() => {
  let period = 'week'; // day | week | month | all

  const getPeriodRange = () => {
    const now = Date.now();
    const d = new Date(); d.setHours(0,0,0,0);
    if (period === 'day')   return { from: d.getTime(), to: now };
    if (period === 'week')  return { from: d.getTime() - 6*86400000, to: now };
    if (period === 'month') return { from: new Date(d.getFullYear(), d.getMonth(), 1).getTime(), to: now };
    return { from: 0, to: now };
  };

  const render = () => {
    const session = Auth.getSession();
    if (!session) return;

    const firstName = session.name.split(' ')[0];
    document.getElementById('dash-name').innerHTML = `Olá, <span>${firstName}</span> 👋`;

    const { from, to } = getPeriodRange();
    const sales    = DB.getSalesInRange(session.userId, from, to);
    const expenses = DB.getExpenses(session.userId);
    const expTotal = expenses.filter(e => e.createdAt >= from && e.createdAt <= to)
                             .reduce((s, e) => s + parseFloat(e.amount), 0);

    const totalSales = DB.sumAmount(sales);
    const allSales   = DB.getSales(session.userId);
    const allTotal   = DB.sumAmount(allSales);

    // Balance display
    document.getElementById('dash-balance').innerHTML =
      `<span class="currency">MZN</span>${App.formatMZN(totalSales)}`;

    // Stats
    document.getElementById('stat-sales-count').textContent = sales.length;
    document.getElementById('stat-expenses').textContent = `MZN ${App.formatMZN(expTotal)}`;
    document.getElementById('stat-total').textContent = `MZN ${App.formatMZN(allTotal)}`;

    // ROI (ROAS Multiplier)
    const roiMultiplier = expTotal > 0 ? (totalSales / expTotal).toFixed(1) : '—';
    document.getElementById('stat-roi').textContent = expTotal > 0 ? `${roiMultiplier}x` : '—';
    document.getElementById('stat-roi-desc').textContent =
      expTotal > 0 ? `Retorno por cada 1 MZN em anúncios` : 'Sem gastos no período';

    // Chart
    setTimeout(() => renderChart(session.userId), 20);

    // Recent transactions
    renderTransactions(session.userId);
  };

  const renderChart = (userId) => {
    const canvas = document.getElementById('dash-chart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width = canvas.offsetWidth * window.devicePixelRatio;
    const H = canvas.height = 100 * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    const w = canvas.offsetWidth, h = 100;

    // Build 7-day data
    const days = 7;
    const labels = [];
    const data = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate() - i);
      const from = d.getTime(); const to = from + 86399999;
      labels.push(['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'][d.getDay()]);
      data.push(DB.sumAmount(DB.getSalesInRange(userId, from, to)));
    }

    const max = Math.max(...data, 1);
    const pad = 16, barW = (w - pad * 2) / days - 6;

    ctx.clearRect(0, 0, w, h);

    // Grid line
    const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
    ctx.lineWidth = 1;
    [0.25, 0.5, 0.75].forEach(f => {
      const y = h - pad - (h - pad * 2) * f;
      ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(w - pad, y); ctx.stroke();
    });

    // Bars
    data.forEach((val, i) => {
      const x = pad + i * ((w - pad * 2) / days);
      const barH = Math.max(4, ((h - pad * 2) * (val / max)));
      const y = h - pad - barH;

      const grad = ctx.createLinearGradient(0, y, 0, h - pad);
      grad.addColorStop(0, isDark ? '#FFFFFF' : '#333333');
      grad.addColorStop(1, isDark ? '#CCCCCC' : '#000000');
      ctx.fillStyle = val > 0 ? grad : (isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)');
      const r = 4;
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + barW - r, y);
      ctx.quadraticCurveTo(x + barW, y, x + barW, y + r);
      ctx.lineTo(x + barW, h - pad);
      ctx.lineTo(x, h - pad);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
      ctx.fill();

      // Label
      const isDarkTheme = document.documentElement.getAttribute('data-theme') !== 'light';
      ctx.fillStyle = isDarkTheme ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.6)';
      ctx.font = `bold ${9 * window.devicePixelRatio / window.devicePixelRatio}px Outfit, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(labels[i], x + barW / 2, h - 2);
    });
  };

  const renderTransactions = (userId) => {
    const sales    = DB.getSales(userId).slice(0, 5);
    const expenses = DB.getExpenses(userId).slice(0, 3);
    const all = [
      ...sales.map(s => ({ ...s, _type: 'sale' })),
      ...expenses.map(e => ({ ...e, _type: 'expense' }))
    ].sort((a, b) => b.createdAt - a.createdAt).slice(0, 6);

    const container = document.getElementById('dash-transactions');
    if (!all.length) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon"><i data-lucide="bar-chart-3"></i></div>
          <div class="empty-title">Nenhuma transação ainda</div>
          <div class="empty-desc">Registe a sua primeira venda usando o botão <strong>+</strong> abaixo.</div>
        </div>`;
      return;
    }

    container.innerHTML = all.map(item => {
      const isSale = item._type === 'sale';
      return `
        <div class="tx-item">
          <div class="tx-icon ${isSale ? 'sale' : 'expense'}">
            ${isSale ? '<i data-lucide="dollar-sign"></i>' : getPlatformIcon(item.platform)}
          </div>
          <div class="tx-info">
            <div class="tx-name">${escHtml(item.product || item.platform || 'Gasto')}</div>
            <div class="tx-date">${App.relativeTime(item.createdAt)}</div>
          </div>
          <div class="tx-amount ${isSale ? 'amount-green' : 'amount-red'}">
            ${isSale ? '+' : '-'} MZN ${App.formatMZN(item.amount)}
          </div>
        </div>`;
    }).join('');
  };

  const getPlatformIcon = (p) => {
    const icons = { Facebook:'🔵', Instagram:'🟣', TikTok:'⚫', WhatsApp:'🟢', Outro:'<i data-lucide="megaphone"></i>' };
    return icons[p] || '<i data-lucide="megaphone"></i>';
  };

  const escHtml = (s) => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

  const initPeriodBtns = () => {
    document.querySelectorAll('.period-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.period-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        period = btn.dataset.period;
        render();
      });
    });
  };

  const init = () => {
    initPeriodBtns();
    window.addEventListener('resize', () => {
      if (document.getElementById('page-dashboard').classList.contains('active')) renderChart(Auth.getSession()?.userId);
    });
  };

  return { render, init };
})();
