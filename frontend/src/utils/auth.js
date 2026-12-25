export const AUTH_CHANGED_EVENT = 'ats-auth-changed';

export function getStoredToken() {
  return localStorage.getItem('ats_token');
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem('ats_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveAuthSession(token, user) {
  if (token) {
    localStorage.setItem('ats_token', token);
  }
  if (user) {
    localStorage.setItem('ats_user', JSON.stringify(user));
  }
  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}

export function clearAuthSession() {
  localStorage.removeItem('ats_token');
  localStorage.removeItem('ats_user');
  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}

export function isHrUser(user = getStoredUser()) {
  return user?.role === 'hr';
}
