const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api')
).replace(/\/+$/, '');

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body } = options;

  const fetchOptions = {
    method,
    credentials: 'include',
    headers: {},
  };

  if (body !== undefined) {
    fetchOptions.headers['Content-Type'] = 'application/json';
    fetchOptions.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, fetchOptions);
  } catch {
    throw new Error('Unable to reach the server. Please check that the backend is running.');
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    if (response.status === 401 && data?.code === 'SESSION_REPLACED') {
      window.dispatchEvent(
        new CustomEvent('safeauth:session-invalid', {
          detail: data.message,
        })
      );
    }
    const error = new Error(data?.message || 'Request failed.');
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}
