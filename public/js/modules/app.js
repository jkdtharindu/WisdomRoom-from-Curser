const API = {
  async request(url, options = {}) {
    const defaults = {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' }
    };
    const config = { ...defaults, ...options, headers: { ...defaults.headers, ...options.headers } };
    const res = await fetch(url, config);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Request failed: ${res.status}`);
    return data;
  },

  get(url) { return this.request(url); },
  post(url, body) { return this.request(url, { method: 'POST', body: JSON.stringify(body) }); },
  put(url, body) { return this.request(url, { method: 'PUT', body: JSON.stringify(body) }); },
  delete(url) { return this.request(url, { method: 'DELETE' }); }
};

async function checkAuth() {
  try {
    const data = await API.get('/api/auth/me');
    return data.user;
  } catch {
    return null;
  }
}

function redirectIfNeeded(user, page) {
  if (!user && page !== 'auth' && page !== 'gateway') {
    window.location.href = '/auth';
    return true;
  }
  if (user && !user.onboarding_complete && page !== 'onboarding' && page !== 'auth') {
    window.location.href = '/onboarding';
    return true;
  }
  if (user && user.onboarding_complete && (page === 'auth' || page === 'onboarding')) {
    window.location.href = '/dashboard';
    return true;
  }
  return false;
}

function showAlert(container, message, type = 'error') {
  const el = document.createElement('div');
  el.className = `alert alert-${type}`;
  el.textContent = message;
  container.prepend(el);
  setTimeout(() => el.remove(), 5000);
}

function getMonday(d = new Date()) {
  const date = new Date(d);
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(date.setDate(diff)).toISOString().split('T')[0];
}

function formatDate(dateStr) {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString(
    I18n.locale === 'si' ? 'si-LK' : I18n.locale === 'hi' ? 'hi-IN' : 'en-US',
    { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }
  );
}

window.API = API;
window.checkAuth = checkAuth;
window.redirectIfNeeded = redirectIfNeeded;
window.showAlert = showAlert;
window.getMonday = getMonday;
window.formatDate = formatDate;
