const BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    credentials: 'include',
    headers: {
      ...(options.body && !(options.body instanceof FormData)
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...options.headers,
    },
    ...options,
    body:
      options.body instanceof FormData
        ? options.body
        : options.body
          ? JSON.stringify(options.body)
          : undefined,
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return res.json();
}

export const api = {
  // Auth
  login: (body) => request('/auth/login', { method: 'POST', body }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/auth/me'),

  // Users (admin)
  getUsers: () => request('/users'),
  createUser: (body) => request('/users', { method: 'POST', body }),
  updateUser: (id, body) => request(`/users/${id}`, { method: 'PUT', body }),
  deleteUser: (id) => request(`/users/${id}`, { method: 'DELETE' }),
  getUserDatasets: (id) => request(`/users/${id}/datasets`),
  assignDatasets: (id, dataset_ids) =>
    request(`/users/${id}/datasets`, { method: 'PUT', body: { dataset_ids } }),

  // Datasets
  getDatasets: () => request('/datasets'),
  uploadDataset: (formData) =>
    request('/datasets', { method: 'POST', body: formData }),
  deleteDataset: (id) => request(`/datasets/${id}`, { method: 'DELETE' }),

  // User data access
  getMyDatasets: () => request('/datasets/mine'),
  getDatasetData: (id, params) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/datasets/${id}/data?${qs}`);
  },
  getChartData: (id, params) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/datasets/${id}/chart?${qs}`);
  },
};
