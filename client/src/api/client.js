export async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'include',
    ...options,
    headers: {
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...options.headers,
    },
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json().catch(() => ({})) : null;

  if (!res.ok) {
    const message = data?.message || data?.error || `请求失败 (${res.status})`;
    throw new Error(message);
  }

  return data;
}

export const api = {
  health: () => apiFetch('/api/health'),
  stats: () => apiFetch('/api/stats'),
  news: () => apiFetch('/api/news'),
  getNews: (id) => apiFetch(`/api/news/${id}`),
  addNews: (formData) => apiFetch('/api/news', { method: 'POST', body: formData, headers: {} }),
  updateNews: (id, formData) => apiFetch(`/api/news/${id}`, { method: 'PUT', body: formData, headers: {} }),
  deleteNews: (id) => apiFetch(`/api/news/${id}`, { method: 'DELETE' }),
  countdowns: () => apiFetch('/api/countdowns'),
  authCheck: () => apiFetch('/api/auth/check'),
  login: (username, password) =>
    apiFetch('/api/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
  logout: () => apiFetch('/api/logout', { method: 'POST' }),
  members: () => apiFetch('/api/members'),
  getMember: (id) => apiFetch(`/api/members/${id}`),
  addMember: (formData) => apiFetch('/api/members', { method: 'POST', body: formData, headers: {} }),
  updateMember: (id, formData) =>
    apiFetch(`/api/members/${id}`, { method: 'PUT', body: formData, headers: {} }),
  deleteMember: (id) => apiFetch(`/api/members/${id}`, { method: 'DELETE' }),
  competitions: () => apiFetch('/api/competitions'),
  getCompetition: (id) => apiFetch(`/api/competitions/${id}`),
  addCompetition: (title) =>
    apiFetch('/api/competitions', { method: 'POST', body: JSON.stringify({ title }) }),
  updateCompetition: (id, payload) =>
    apiFetch(`/api/competitions/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteCompetition: (id) => apiFetch(`/api/competitions/${id}`, { method: 'DELETE' }),
  addAward: (compId, formData) =>
    apiFetch(`/api/competitions/${compId}/awards`, { method: 'POST', body: formData, headers: {} }),
  updateAward: (compId, awardId, formData) =>
    apiFetch(`/api/competitions/${compId}/awards/${awardId}`, {
      method: 'PUT',
      body: formData,
      headers: {},
    }),
  deleteAward: (compId, awardId) =>
    apiFetch(`/api/competitions/${compId}/awards/${awardId}`, { method: 'DELETE' }),
  messages: async () => {
    const res = await apiFetch('/api/messages');
    return Array.isArray(res) ? res : res.data || [];
  },
  toggleMessage: (id, read) =>
    apiFetch(`/api/messages/${id}/read`, { method: 'PATCH', body: JSON.stringify({ read }) }),
  deleteMessage: (id) => apiFetch(`/api/messages/${id}`, { method: 'DELETE' }),
  ips: async () => {
    const res = await apiFetch('/api/ips');
    return Array.isArray(res) ? res : res.data || [];
  },
  getIp: async (id) => {
    const res = await apiFetch(`/api/ips/${id}`);
    return res.data ?? res;
  },
  addIp: (formData) => apiFetch('/api/ips', { method: 'POST', body: formData, headers: {} }),
  updateIp: (id, formData) =>
    apiFetch(`/api/ips/${id}`, { method: 'PUT', body: formData, headers: {} }),
  deleteIp: (id) => apiFetch(`/api/ips/${id}`, { method: 'DELETE' }),
  addCountdown: (payload) =>
    apiFetch('/api/countdowns', { method: 'POST', body: JSON.stringify(payload) }),
  updateCountdown: (id, payload) =>
    apiFetch(`/api/countdowns/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteCountdown: (id) => apiFetch(`/api/countdowns/${id}`, { method: 'DELETE' }),
  backupDatabase: () => fetch('/api/database/backup', { credentials: 'include' }),
};
