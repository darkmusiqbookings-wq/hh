/* ============================================================
   TAKO — Sales Module
   ============================================================ */

const Sales = (() => {
  let imageData = null;
  let filterType = 'all';
  // Flag to know if we should return to sale modal after adding a product
  let returnToSaleModal = false;

  const escHtml = (s) => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

  const render = () => {
    const session = Auth.getSession();
    if (!session) return;
    const sales = DB.getSales(session.userId);
    renderList(sales);
  };

  const renderList = (sales) => {
    const container = document.getElementById('sales-list');
    if (!container) return;

    const filtered = filterType === 'all' ? sales :
      sales.filter(s => {
        if (filterType === 'today') {
          const d = new Date(); d.setHours(0,0,0,0);
          return s.createdAt >= d.getTime();
        }
        if (filterType === 'week') {
          return s.createdAt >= Date.now() - 7*86400000;
        }
        return true;
      });

    if (!filtered.length) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">🛍️</div>
          <div class="empty-title">Nenhuma venda registada</div>
          <div class="empty-desc">Toque em <strong>+</strong> para registar a sua primeira venda.</div>
        </div>`;
      return;
    }

    container.innerHTML = filtered.map(sale => `
      <div class="card" style="margin-bottom:10px;" onclick="Sales.openDetail('${sale.id}')">
        <div class="sale-detail-header" style="margin-bottom:0;border-bottom:none;padding-bottom:0;">
          <div class="sale-detail-img" style="background:var(--surface-3);overflow:hidden;">
            ${sale.image
              ? `<img src="${sale.image}" style="width:100%;height:100%;object-fit:cover;border-radius:12px;">`
              : `<span style="font-size:24px;"><i data-lucide="package"></i></span>`}
          </div>
          <div class="sale-detail-meta" style="flex:1;">
            <div class="sale-detail-product">${escHtml(sale.product)}</div>
            <div class="sale-detail-date">${App.relativeTime(sale.createdAt)}</div>
            ${sale.commission && parseFloat(sale.commission) > 0
              ? `<div style="font-size:12px;font-weight:700;color:#4ade80;margin-top:3px;">💸 Comissão: MZN ${App.formatMZN(sale.commission)}</div>`
              : ''}
          </div>
          <div>
            <div class="amount amount-sm amount-green">+MZN ${App.formatMZN(sale.amount)}</div>
            <div style="text-align:right;margin-top:6px;">
              <span class="badge badge-green">✓ Venda</span>
            </div>
          </div>
        </div>
      </div>`).join('');
  };

  /* ── Product dropdown population ── */
  const populateProductSelect = () => {
    const session = Auth.getSession();
    if (!session) return;
    const select = document.getElementById('sale-product');
    if (!select) return;

    const products = DB.getProducts(session.userId);

    // Clear existing options
    select.innerHTML = '';

    if (products.length === 0) {
      select.innerHTML = '<option value="" disabled selected>Adicione um produto primeiro...</option>';
      return;
    }

    if (products.length === 1) {
      // Auto-select the only product
      select.innerHTML = `<option value="${escHtml(products[0].name)}" selected>${escHtml(products[0].name)}</option>`;
    } else {
      select.innerHTML = '<option value="" disabled selected>Selecione um produto...</option>';
      products.forEach(p => {
        select.innerHTML += `<option value="${escHtml(p.name)}">${escHtml(p.name)}</option>`;
      });
    }
  };

  const openModal = () => {
    imageData = null;
    document.getElementById('sale-image-preview').style.display = 'none';
    document.getElementById('sale-upload-zone').style.display = 'flex';
    populateProductSelect();
    document.getElementById('sale-amount').value = '';
    document.getElementById('sale-note').value = '';
    // Reset operator
    const opField = document.getElementById('sale-operator');
    if (opField) opField.value = '';
    const opBadge = document.getElementById('sale-operator-badge');
    if (opBadge) opBadge.style.display = 'none';
    document.getElementById('modal-sale').classList.add('open');
  };

  const closeModal = () => document.getElementById('modal-sale').classList.remove('open');

  const openDetail = (id) => {
    const session = Auth.getSession();
    const sale = DB.getSales(session.userId).find(s => s.id === id);
    if (!sale) return;

    const modal = document.getElementById('modal-sale-detail');
    document.getElementById('detail-product').textContent = sale.product;
    document.getElementById('detail-date').textContent = App.formatDateTime(sale.createdAt);
    document.getElementById('detail-amount').textContent = `MZN ${App.formatMZN(sale.amount)}`;
    document.getElementById('detail-qty').textContent = sale.qty || '—';
    document.getElementById('detail-note').textContent = sale.note || '—';
    // Commission
    const detailComm = document.getElementById('detail-commission');
    if (detailComm) {
      detailComm.textContent = sale.commission && parseFloat(sale.commission) > 0
        ? `MZN ${App.formatMZN(sale.commission)}`
        : '—';
    }
    const imgEl = document.getElementById('detail-img');
    if (sale.image) { imgEl.src = sale.image; imgEl.style.display = 'block'; }
    else { imgEl.style.display = 'none'; }

    document.getElementById('detail-delete-btn').onclick = () => {
      if (!confirm('Eliminar esta venda?')) return;
      DB.deleteSale(session.userId, sale.id);
      closeDetailModal();
      render();
      Dashboard.render();
      App.toast('Venda eliminada.', 'info', '<i data-lucide="trash-2"></i>');
    };

    modal.classList.add('open');
  };

  const closeDetailModal = () => document.getElementById('modal-sale-detail').classList.remove('open');

  const detectOperator = () => {
    // Read from hidden operator field set during OCR
    return document.getElementById('sale-operator')?.value || '';
  };

  const saveSale = () => {
    const session = Auth.getSession();
    const product = document.getElementById('sale-product').value.trim();
    const amount  = document.getElementById('sale-amount').value.trim();
    const note     = document.getElementById('sale-note').value.trim();
    const operator = detectOperator();

    if (!product || !amount) { App.toast('Produto e valor são obrigatórios.', 'error', '<i data-lucide="alert-triangle"></i>'); return; }
    if (isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) { App.toast('Valor inválido.', 'error', '<i data-lucide="alert-triangle"></i>'); return; }

    const sale = DB.addSale(session.userId, { product, amount: parseFloat(amount), note, operator });

    closeModal();
    render();
    Dashboard.render();
    App.toast(`Venda de MZN ${App.formatMZN(amount)} registada!`, 'success', '<i data-lucide="check"></i>');

    // System notification
    fireNotification(sale);
  };

  const fireNotification = (sale) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      const operatorText = sale.operator ? ` (${sale.operator})` : '';
      const title = `Venda Aprovada${operatorText}`;
      const body = `Valor: ${App.formatMZN(sale.amount)} MZN`;
      const options = {
        body: body,
        icon: './icon-192.png',
        badge: './icon-192.png',
        vibrate: [200, 100, 200]
      };

      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.ready.then(registration => {
          registration.showNotification(title, options);
        }).catch(() => new Notification(title, options));
      } else {
        new Notification(title, options);
      }
    }
  };

  const initUpload = () => {
    const zone = document.getElementById('sale-upload-zone');
    const input = document.getElementById('sale-file-input');
    const preview = document.getElementById('sale-image-preview');
    const previewImg = document.getElementById('sale-preview-img');

    zone.addEventListener('click', () => input.click());
    input.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (file.size > 8 * 1024 * 1024) { App.toast('Imagem demasiado grande (máx 8MB).', 'error', '<i data-lucide="alert-triangle"></i>'); return; }
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const cvs = document.createElement('canvas');
          let w = img.width, h = img.height;
          const maxDim = 800;
          if (w > maxDim || h > maxDim) {
            if (w > h) { h = Math.round(h * maxDim / w); w = maxDim; }
            else { w = Math.round(w * maxDim / h); h = maxDim; }
          }
          cvs.width = w; cvs.height = h;
          const ctx = cvs.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          
          imageData = cvs.toDataURL('image/jpeg', 0.8);
          previewImg.src = imageData;
          zone.style.display = 'none';
          preview.style.display = 'block';

          // OCR only — extract data then discard image
          extractDataFromImage(imageData).then(() => {
            imageData = null;
            input.value = '';
            preview.style.display = 'none';
            zone.style.display = 'flex';
          });
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });

    document.getElementById('sale-preview-remove').addEventListener('click', () => {
      imageData = null;
      input.value = '';
      preview.style.display = 'none';
      zone.style.display = 'flex';
    });

    // Drag & drop
    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('drag-over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('drag-over');
      const file = e.dataTransfer.files[0];
      if (file && file.type.startsWith('image/')) {
        input.files = e.dataTransfer.files;
        input.dispatchEvent(new Event('change'));
      }
    });
  };

  /* Detect payment operator from OCR text */
  const detectOperatorFromText = (text) => {
    const t = text.toLowerCase();
    if (t.includes('emola') || t.includes('e-mola') || t.includes('emola.co.mz')) return 'eMola';
    if (t.includes('m-pesa') || t.includes('mpesa') || t.includes('m pesa') || t.includes('vodacom')) return 'M-Pesa';
    return '';
  };

  const extractDataFromImage = async (base64Img) => {
    if (typeof Tesseract === 'undefined') {
      App.toast('Sistema de leitura de imagem ainda a carregar...', 'error', '<i data-lucide="alert-triangle"></i>');
      return;
    }
    App.toast('A analisar o comprovativo (isto pode demorar alguns segundos)...', 'info', '⏳');

    try {
      const { data: { text } } = await Tesseract.recognize(base64Img, 'por');
      if (!text) {
        App.toast('Nenhum texto encontrado na imagem.', 'error', '<i data-lucide="x"></i>');
        return;
      }

      // Store the OCR text in hidden note field
      document.getElementById('sale-note').value = "Leitura da Imagem:\n" + text.trim();

      // Detectar operadora
      const operator = detectOperatorFromText(text);
      const operatorField = document.getElementById('sale-operator');
      if (operatorField) operatorField.value = operator;

      // Show operator badge in the modal
      const badgeEl = document.getElementById('sale-operator-badge');
      if (badgeEl) {
        if (operator) {
          const colors = { 'eMola': '#e63946', 'M-Pesa': '#d62828' };
          const icons  = { 'eMola': '<i data-lucide="smartphone"></i>', 'M-Pesa': '<i data-lucide="smartphone-charging"></i>' };
          badgeEl.style.display = 'inline-flex';
          badgeEl.style.background = colors[operator] || 'var(--surface-3)';
          badgeEl.textContent = `${icons[operator] || ''} ${operator} detectado`;
        } else {
          badgeEl.style.display = 'none';
        }
      }

      let amount = null;
      let sender = '';
      
      const cleanText = text.replace(/\n/g, ' ');

      // Procura flexível pela palavra 'Recebeste' e o número a seguir, até 'de'
      const rx = /Recebeste[^\d]*?([\d.,\s]+)[^\d]*?de\s+(?:conta[^,]*?nome:\s*)?(.*?)(?:\s+aos|\s+as|\s+a0s|\s+a\s*s|\s+as\s+\d|\s+aos\s+\d)/i;
      const match = cleanText.match(rx);

      if (match) {
        amount = match[1];
        sender = match[2];
      }

      if (amount) {
        let cleanStr = amount.replace(/[^\d.,]/g, ''); 
        if (cleanStr.includes(',') && cleanStr.includes('.')) {
          cleanStr = cleanStr.replace(/,/g, '');
        } else if (cleanStr.includes(',') && cleanStr.split(',').length === 2 && cleanStr.split(',')[1].length <= 2) {
          cleanStr = cleanStr.replace(',', '.');
        } else {
          cleanStr = cleanStr.replace(/,/g, '');
        }

        const cleanAmount = parseFloat(cleanStr);
        if (!isNaN(cleanAmount)) {
          document.getElementById('sale-amount').value = cleanAmount;
          App.toast(`Valor extraído do comprovativo${operator ? ' (' + operator + ')' : ''}!`, 'success', '<i data-lucide="sparkles"></i>');
        }
      } else {
        App.toast('Não foi possível detetar automaticamente o valor. Preencha manualmente.', 'info', '<i data-lucide="lightbulb"></i>');
      }
    } catch (err) {
      console.error('OCR Error:', err);
      App.toast('Ocorreu um erro ao analisar a imagem.', 'error', '<i data-lucide="alert-triangle"></i>');
    }
  };

  /* ── Product Management ── */
  const openProductModal = (fromSaleModal = false) => {
    returnToSaleModal = fromSaleModal;
    document.getElementById('product-name').value = '';
    document.getElementById('modal-add-product').classList.add('open');
  };

  const closeProductModal = () => {
    document.getElementById('modal-add-product').classList.remove('open');
  };

  const saveProduct = () => {
    const session = Auth.getSession();
    if (!session) return;
    const name = document.getElementById('product-name').value.trim();
    if (!name) { App.toast('Nome do produto é obrigatório.', 'error', '<i data-lucide="alert-triangle"></i>'); return; }

    // Check for duplicate
    const existing = DB.getProducts(session.userId);
    if (existing.find(p => p.name.toLowerCase() === name.toLowerCase())) {
      App.toast('Já existe um produto com esse nome.', 'error', '<i data-lucide="alert-triangle"></i>');
      return;
    }

    DB.addProduct(session.userId, { name });
    closeProductModal();
    App.toast(`Produto "${name}" adicionado!`, 'success', '<i data-lucide="package"></i>');

    // Refresh products list in settings
    renderProductsList();

    // If we came from the sale modal, refresh dropdown and re-open
    if (returnToSaleModal) {
      populateProductSelect();
      // Auto-select the newly added product
      const select = document.getElementById('sale-product');
      if (select) select.value = name;
    }
  };

  const renderProductsList = () => {
    const session = Auth.getSession();
    if (!session) return;
    const container = document.getElementById('products-list');
    const emptyEl = document.getElementById('products-empty');
    if (!container || !emptyEl) return;

    const products = DB.getProducts(session.userId);

    if (products.length === 0) {
      container.innerHTML = '';
      emptyEl.style.display = 'block';
      return;
    }

    emptyEl.style.display = 'none';
    container.innerHTML = products.map(p => `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:var(--surface-2);border:1px solid var(--border);border-radius:var(--radius-sm);">
        <div style="display:flex;align-items:center;gap:10px;">
          <span style="font-size:18px;"><i data-lucide="package"></i></span>
          <span style="font-size:14px;font-weight:600;color:var(--text-primary);">${escHtml(p.name)}</span>
        </div>
        <button onclick="Sales.deleteProduct('${p.id}')" class="icon-btn" style="color:var(--red);font-size:14px;width:32px;height:32px;" title="Eliminar"><i data-lucide="trash-2"></i></button>
      </div>
    `).join('');
  };

  const deleteProductAction = (productId) => {
    if (!confirm('Eliminar este produto?')) return;
    const session = Auth.getSession();
    if (!session) return;
    DB.deleteProduct(session.userId, productId);
    renderProductsList();
    App.toast('Produto eliminado.', 'info', '<i data-lucide="trash-2"></i>');
  };

  const initFilters = () => {
    document.querySelectorAll('#sales-filter .filter-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('#sales-filter .filter-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        filterType = chip.dataset.filter;
        render();
      });
    });
  };

  const initProductModal = () => {
    // Save product button
    document.getElementById('btn-save-product').addEventListener('click', saveProduct);

    // Close product modal
    document.querySelectorAll('.close-modal-product').forEach(b => b.addEventListener('click', closeProductModal));
    document.getElementById('modal-add-product').addEventListener('click', (e) => {
      if (e.target === document.getElementById('modal-add-product')) closeProductModal();
    });

    // Allow Enter key to save product
    document.getElementById('product-name').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); saveProduct(); }
    });
  };

  const init = () => {
    initUpload();
    initFilters();
    initProductModal();
    document.getElementById('btn-save-sale').addEventListener('click', saveSale);
    document.getElementById('modal-sale').addEventListener('click', (e) => {
      if (e.target === document.getElementById('modal-sale')) closeModal();
    });
    document.getElementById('modal-sale-detail').addEventListener('click', (e) => {
      if (e.target === document.getElementById('modal-sale-detail')) closeDetailModal();
    });
    document.querySelectorAll('.close-modal-sale').forEach(b => b.addEventListener('click', closeModal));
    document.querySelectorAll('.close-detail-modal').forEach(b => b.addEventListener('click', closeDetailModal));
  };

  return { render, openModal, openDetail, init, renderProductsList, deleteProduct: deleteProductAction, openProductModal };
})();
