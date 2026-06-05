/* ============================================================
   TAKO — Card de Faturamento Total
   Generates a share card showing total billing for a period
   ============================================================ */

const NotifPage = (() => {
  let currentTheme = 'dark';
  let currentPeriod = 'today'; // today | week | month | all
  let canvas, ctx;

  const THEMES = {
    dark: {
      bg1: '#0D0D0D', bg2: '#1A1A1A',
      accent1: '#FFFFFF', accent2: '#CCCCCC',
      text: '#FFFFFF', subtext: '#A0A0A0',
      badge_bg: 'rgba(255,255,255,0.1)', badge_border: '#FFFFFF',
      badge_text: '#FFFFFF', card_border: 'rgba(255,255,255,0.2)'
    },
    light: {
      bg1: '#FFFFFF', bg2: '#F5F5F5',
      accent1: '#000000', accent2: '#333333',
      text: '#000000', subtext: '#555555',
      badge_bg: 'rgba(0,0,0,0.08)', badge_border: '#000000',
      badge_text: '#000000', card_border: 'rgba(0,0,0,0.15)'
    },
    accent: {
      bg1: '#1F1F1F', bg2: '#161616',
      accent1: '#FFFFFF', accent2: '#A0A0A0',
      text: '#FFFFFF', subtext: '#A0A0A0',
      badge_bg: 'rgba(255,255,255,0.1)', badge_border: '#FFFFFF',
      badge_text: '#FFFFFF', card_border: 'rgba(255,255,255,0.2)'
    }
  };

  /* ── Get period data ── */
  const getPeriodData = () => {
    const session = Auth.getSession();
    if (!session) return { total: 0, count: 0, label: '' };
    const allSales = DB.getSales(session.userId);
    const now = Date.now();

    let filtered, label, sublabel;
    const todayStart = new Date(); todayStart.setHours(0,0,0,0);

    switch (currentPeriod) {
      case 'today':
        filtered = allSales.filter(s => s.createdAt >= todayStart.getTime());
        label    = 'HOJE';
        sublabel = new Date().toLocaleDateString('pt-MZ', { day: '2-digit', month: 'long', year: 'numeric' });
        break;
      case 'week':
        filtered = allSales.filter(s => s.createdAt >= now - 7 * 86400000);
        label    = 'ESTA SEMANA';
        sublabel = 'Últimos 7 dias';
        break;
      case 'month':
        filtered = allSales.filter(s => {
          const d = new Date(s.createdAt);
          const now2 = new Date();
          return d.getMonth() === now2.getMonth() && d.getFullYear() === now2.getFullYear();
        });
        label    = 'ESTE MÊS';
        sublabel = new Date().toLocaleDateString('pt-MZ', { month: 'long', year: 'numeric' });
        break;
      case 'all':
      default:
        filtered = allSales;
        label    = 'FATURAMENTO TOTAL';
        sublabel = 'Desde o início';
        break;
    }

    const total = filtered.reduce((sum, s) => sum + (parseFloat(s.amount) || 0), 0);
    return { total, count: filtered.length, label, sublabel };
  };

  const render = () => {
    canvas = document.getElementById('notif-canvas');
    ctx    = canvas?.getContext('2d');
    if (!canvas) return;
    drawCard();
  };

  /* ─────────────────────────────────────────
     MAIN CARD DRAW
  ───────────────────────────────────────── */
  const drawCard = () => {
    if (!canvas || !ctx) return;

    const W = canvas.width  = 540;
    const H = canvas.height = 960;
    const T = THEMES[currentTheme] || THEMES.dark;
    const { total, count, label, sublabel } = getPeriodData();

    /* Background gradient */
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, T.bg1);
    bg.addColorStop(1, T.bg2);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    /* Decorative circles */
    drawCircle(ctx, W * 0.85, -H * 0.05, 280, T.accent1, 0.07);
    drawCircle(ctx, -W * 0.1,  H * 0.85, 220, T.accent1, 0.05);
    drawCircle(ctx, W * 0.5,   H * 0.5,  180, T.accent1, 0.03);

    /* Top grid lines */
    drawGrid(ctx, W, H, T.accent1);

    /* Card frame */
    roundRect(ctx, 28, 28, W - 56, H - 56, 36);
    ctx.strokeStyle = T.card_border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    /* ── LOGO ── */
    const logoY = 80;
    drawLogo(ctx, W/2, logoY, T);

    /* ── BADGE: period label ── */
    const badgeY = logoY + 110;
    drawBadge(ctx, W/2, badgeY, `❖  ${label}  ❖`, T);

    /* ── Sublabel ── */
    ctx.fillStyle = T.subtext;
    ctx.font = '400 14px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(sublabel, W/2, badgeY + 46);

    /* ── Separator ── */
    const sepY = badgeY + 70;
    const grad2 = ctx.createLinearGradient(60, sepY, W-60, sepY);
    grad2.addColorStop(0, 'transparent');
    grad2.addColorStop(0.5, T.accent1);
    grad2.addColorStop(1, 'transparent');
    ctx.strokeStyle = grad2;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(60, sepY); ctx.lineTo(W-60, sepY); ctx.stroke();

    /* ── Total amount big box ── */
    const amtBoxY = sepY + 28;
    roundRect(ctx, 50, amtBoxY, W - 100, 130, 24);
    const amtBg = ctx.createLinearGradient(50, amtBoxY, W-50, amtBoxY + 130);
    amtBg.addColorStop(0, 'rgba(255,255,255,0.04)');
    amtBg.addColorStop(1, 'rgba(255,255,255,0.01)');
    ctx.fillStyle = amtBg;
    ctx.fill();
    ctx.strokeStyle = T.badge_border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = T.subtext;
    ctx.font = '600 13px Outfit, sans-serif';
    ctx.letterSpacing = '2px';
    ctx.textAlign = 'center';
    ctx.fillText('FATURAMENTO TOTAL', W/2, amtBoxY + 34);
    ctx.letterSpacing = '0px';

    ctx.fillStyle = T.accent1;
    ctx.font = 'bold 52px Outfit, sans-serif';
    ctx.fillText(`${App.formatMZN(total)} MZN`, W/2, amtBoxY + 100);

    /* ── Number of sales ── */
    const salesCountY = amtBoxY + 180;
    ctx.fillStyle = T.subtext;
    ctx.font = '500 15px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${count} venda${count !== 1 ? 's' : ''} realizada${count !== 1 ? 's' : ''}`, W/2, salesCountY);

    /* ── Motivational line ── */
    const motiveY = salesCountY + 48;
    ctx.fillStyle = T.subtext;
    ctx.font = '500 16px Outfit, sans-serif';
    ctx.fillText('Cada venda é uma vitória! 💪', W/2, motiveY);

    /* ── Bottom brand ── */
    const botY = H - 80;
    const sep2 = ctx.createLinearGradient(60, botY - 20, W-60, botY - 20);
    sep2.addColorStop(0, 'transparent');
    sep2.addColorStop(0.5, T.card_border);
    sep2.addColorStop(1, 'transparent');
    ctx.strokeStyle = sep2;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(60, botY - 20); ctx.lineTo(W-60, botY - 20); ctx.stroke();

    ctx.fillStyle = T.accent1;
    ctx.font = 'bold 22px Outfit, sans-serif';
    ctx.letterSpacing = '4px';
    ctx.fillText('TAKO PAGO', W/2, botY + 8);
    ctx.letterSpacing = '0px';
    ctx.fillStyle = T.subtext;
    ctx.font = '400 12px Outfit, sans-serif';
    ctx.fillText('Gestão de Vendas Nacional', W/2, botY + 30);
  };

  /* ─── Helpers ─── */
  const drawCircle = (ctx, x, y, r, color, alpha) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI*2);
    ctx.fill();
    ctx.restore();
  };

  const drawGrid = (ctx, W, H, color) => {
    ctx.save();
    ctx.globalAlpha = 0.03;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H * 0.3); ctx.stroke();
    }
    ctx.restore();
  };

  const drawLogo = (ctx, cx, cy, T) => {
    const size = 52;
    const x = cx - size/2, y = cy - size/2;
    roundRect(ctx, x, y, size, size, 16);
    const lg = ctx.createLinearGradient(x, y, x + size, y + size);
    lg.addColorStop(0, T.accent1);
    lg.addColorStop(1, T.accent2);
    ctx.fillStyle = lg;
    ctx.fill();
    ctx.fillStyle = currentTheme === 'light' ? '#FFFFFF' : '#0D0D0D';
    ctx.font = 'bold 22px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('T', cx, cy + 8);
  };

  const drawBadge = (ctx, cx, y, text, T) => {
    const baseW = 300;
    const extraW = Math.max(0, (text.length - 24) * 6);
    const w = baseW + extraW, h = 28;
    const x = cx - w/2;
    roundRect(ctx, x, y, w, h, 14);
    ctx.fillStyle = T.badge_bg;
    ctx.fill();
    ctx.strokeStyle = T.badge_border;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = T.badge_text;
    ctx.font = 'bold 11px Outfit, sans-serif';
    ctx.letterSpacing = '2px';
    ctx.textAlign = 'center';
    ctx.fillText(text, cx, y + 19);
    ctx.letterSpacing = '0px';
  };

  const roundRect = (ctx, x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  /* ── Download & Share ── */
  const downloadCard = () => {
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `tako-faturamento-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    App.toast('Card descarregado!', 'success', '⬇️');
  };

  const shareCard = async () => {
    if (!canvas) return;
    try {
      canvas.toBlob(async (blob) => {
        const file = new File([blob], 'tako-faturamento.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          const { total } = getPeriodData();
          await navigator.share({ files: [file], title: 'TAKO — Faturamento!', text: `Faturamento de MZN ${App.formatMZN(total)}! <i data-lucide="dollar-sign"></i>` });
        } else {
          downloadCard();
        }
      }, 'image/png');
    } catch(e) {
      if (e.name !== 'AbortError') App.toast('Erro ao partilhar. Tente descarregar.', 'error', '<i data-lucide="alert-triangle"></i>');
    }
  };

  const init = () => {
    document.getElementById('btn-download-card')?.addEventListener('click', downloadCard);
    document.getElementById('btn-share-card')?.addEventListener('click', shareCard);

    /* Theme buttons */
    document.querySelectorAll('.notif-theme-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.notif-theme-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentTheme = btn.dataset.theme;
        drawCard();
      });
    });

    /* Period buttons */
    document.querySelectorAll('.notif-period-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.notif-period-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentPeriod = btn.dataset.period;
        drawCard();
      });
    });
  };

  /* openGeneratorWithSale kept for compatibility but ignored */
  const openGeneratorWithSale = () => {
    App.navigate('notifications');
    setTimeout(drawCard, 100);
  };

  return { render, openGeneratorWithSale, downloadCard, shareCard, init };
})();
