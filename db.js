/* ============================================================
   TAKO — Database Layer (localStorage)
   ============================================================ */

const DB = (() => {
  const KEY = {
    users: 'tako_users',
    session: 'tako_session',
    sales: 'tako_sales',
    expenses: 'tako_expenses',
    settings: 'tako_settings',
    products: 'tako_products',
  };

  const get = (key) => { try { return JSON.parse(localStorage.getItem(key)) || null; } catch { return null; } };
  const set = (key, val) => {
    try {
      localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch (e) {
      console.error('Storage error:', e);
      if (e.name === 'QuotaExceededError') {
        alert('Memória do navegador cheia! Por favor, elimine algumas vendas antigas ou limpe a cache.');
      }
      return false;
    }
  };

  /* ── Users ── */
  const getUsers = () => get(KEY.users) || {};
  const saveUsers = (u) => set(KEY.users, u);

  const createUser = (email, name, phone, passwordHash) => {
    const users = getUsers();
    if (users[email]) return { ok: false, msg: 'Este e-mail já está registrado.' };
    const id = 'u_' + Date.now();
    users[email] = { id, email, name, phone, passwordHash, createdAt: Date.now(), theme: 'dark' };
    saveUsers(users);
    return { ok: true, user: users[email] };
  };

  const loginUser = (email, passwordHash) => {
    const users = getUsers();
    const user = users[email];
    if (!user) return { ok: false, msg: 'E-mail não encontrado.' };
    if (user.passwordHash !== passwordHash) return { ok: false, msg: 'Senha incorreta.' };
    return { ok: true, user };
  };

  const updateUser = (email, fields) => {
    const users = getUsers();
    if (!users[email]) return;
    users[email] = { ...users[email], ...fields };
    saveUsers(users);
    return users[email];
  };

  /* ── Session ── */
  const getSession = () => get(KEY.session);
  const setSession = (user) => set(KEY.session, { userId: user.id, email: user.email, name: user.name, phone: user.phone, theme: user.theme });
  const clearSession = () => localStorage.removeItem(KEY.session);

  /* ── Sales ── */
  const getSales = (userId) => {
    const all = get(KEY.sales) || {};
    return (all[userId] || []).sort((a, b) => b.createdAt - a.createdAt);
  };
  const addSale = (userId, sale) => {
    const all = get(KEY.sales) || {};
    if (!all[userId]) all[userId] = [];
    const entry = { id: 's_' + Date.now(), ...sale, createdAt: Date.now() };
    all[userId].unshift(entry);
    set(KEY.sales, all);
    return entry;
  };
  const deleteSale = (userId, saleId) => {
    const all = get(KEY.sales) || {};
    if (!all[userId]) return;
    all[userId] = all[userId].filter(s => s.id !== saleId);
    set(KEY.sales, all);
  };

  /* ── Expenses ── */
  const getExpenses = (userId) => {
    const all = get(KEY.expenses) || {};
    return (all[userId] || []).sort((a, b) => b.createdAt - a.createdAt);
  };
  const addExpense = (userId, expense) => {
    const all = get(KEY.expenses) || {};
    if (!all[userId]) all[userId] = [];
    const entry = { id: 'e_' + Date.now(), ...expense, createdAt: Date.now() };
    all[userId].unshift(entry);
    set(KEY.expenses, all);
    return entry;
  };
  const deleteExpense = (userId, expId) => {
    const all = get(KEY.expenses) || {};
    if (!all[userId]) return;
    all[userId] = all[userId].filter(e => e.id !== expId);
    set(KEY.expenses, all);
  };

  /* ── Settings ── */
  const getSettings = (userId) => {
    const all = get(KEY.settings) || {};
    return all[userId] || { theme: 'dark', currency: 'MZN', notifications: true };
  };
  const saveSettings = (userId, settings) => {
    const all = get(KEY.settings) || {};
    all[userId] = { ...getSettings(userId), ...settings };
    set(KEY.settings, all);
  };

  /* ── Stats helpers ── */
  const getSalesInRange = (userId, from, to) => {
    return getSales(userId).filter(s => s.createdAt >= from && s.createdAt <= to);
  };

  const sumAmount = (items) => items.reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0);

  /* ── Products ── */
  const getProducts = (userId) => {
    const all = get(KEY.products) || {};
    return (all[userId] || []).sort((a, b) => a.name.localeCompare(b.name));
  };
  const addProduct = (userId, product) => {
    const all = get(KEY.products) || {};
    if (!all[userId]) all[userId] = [];
    const entry = { id: 'p_' + Date.now(), ...product, createdAt: Date.now() };
    all[userId].push(entry);
    set(KEY.products, all);
    return entry;
  };
  const updateProduct = (userId, productId, fields) => {
    const all = get(KEY.products) || {};
    if (!all[userId]) return;
    const idx = all[userId].findIndex(p => p.id === productId);
    if (idx === -1) return;
    all[userId][idx] = { ...all[userId][idx], ...fields };
    set(KEY.products, all);
    return all[userId][idx];
  };
  const deleteProduct = (userId, productId) => {
    const all = get(KEY.products) || {};
    if (!all[userId]) return;
    all[userId] = all[userId].filter(p => p.id !== productId);
    set(KEY.products, all);
  };

  return {
    createUser, loginUser, updateUser,
    getSession, setSession, clearSession,
    getSales, addSale, deleteSale,
    getExpenses, addExpense, deleteExpense,
    getProducts, addProduct, updateProduct, deleteProduct,
    getSettings, saveSettings,
    getSalesInRange, sumAmount
  };
})();
