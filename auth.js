/* ============================================================
   TAKO — Auth Module
   ============================================================ */

const Auth = (() => {

  /* Simple hash (não é criptografia real, mas protege no localStorage) */
  const hashPass = (str) => {
    let hash = 5381;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) + hash) ^ str.charCodeAt(i);
    }
    return (hash >>> 0).toString(36);
  };

  let _session = null;

  const getSession = () => {
    if (_session) return _session;
    _session = DB.getSession();
    return _session;
  };

  const isLoggedIn = () => !!getSession();

  const login = (email, password) => {
    const hash = hashPass(password.trim());
    const result = DB.loginUser(email.trim().toLowerCase(), hash);
    if (result.ok) {
      _session = null;
      DB.setSession(result.user);
      _session = DB.getSession();
      applyTheme(result.user.theme || 'dark');
    }
    return result;
  };

  const register = (email, name, phone, password) => {
    const hash = hashPass(password.trim());
    const result = DB.createUser(email.trim().toLowerCase(), name.trim(), phone.trim(), hash);
    if (result.ok) {
      _session = null;
      DB.setSession(result.user);
      _session = DB.getSession();
      applyTheme('dark');
    }
    return result;
  };

  const logout = () => {
    _session = null;
    DB.clearSession();
    applyTheme('dark');
    App.navigate('auth');
  };

  const updateSession = (fields) => {
    const s = getSession();
    if (!s) return;
    const updated = DB.updateUser(s.email, fields);
    if (updated) {
      DB.setSession(updated);
      _session = null;
    }
  };

  const applyTheme = (theme) => {
    document.documentElement.setAttribute('data-theme', theme === 'light' ? 'light' : 'dark');
  };

  return { getSession, isLoggedIn, login, register, logout, updateSession, applyTheme, hashPass };
})();
