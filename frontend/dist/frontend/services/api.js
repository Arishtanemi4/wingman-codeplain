import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL;

/**
 * extractErrorMessage
 * Flattens FastAPI validation errors or generic API errors into a human-readable string.
 * @param {Object} error - The error object from Axios.
 * @returns {string} - A clean, descriptive error message.
 */
export const extractErrorMessage = (error) => {
  if (!error.response) {
    return error.message || "Network error: Unable to reach the server.";
  }

  const data = error.response.data;

  // Handle FastAPI / Pydantic validation errors (often returned as a list in 'detail')
  if (data?.detail && Array.isArray(data.detail)) {
    return data.detail
      .map((err) => {
        const field = err.loc ? err.loc[err.loc.length - 1] : "field";
        return `${field}: ${err.msg}`;
      })
      .join(". ");
  }

  // Handle explicit error detail string from backend
  if (typeof data?.detail === 'string') {
    return data.detail;
  }

  // Handle generic error key
  if (data?.error) {
    return typeof data.error === 'string' ? data.error : JSON.stringify(data.error);
  }

  // Fallback to status text or message
  return `Error ${error.response.status}: ${error.response.statusText || "Internal Server Error"}`;
};

export const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const slowApi = axios.create({
  baseURL,
  timeout: 300000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const setupInterceptors = (instance) => {
  instance.interceptors.response.use(
    (response) => response,
    (error) => {
      const message = extractErrorMessage(error);
      const url = error.config?.url || "unknown url";
      console.error(`[API Error] ${url} | Message: ${message}`, {
        original: error.response?.data,
        status: error.response?.status
      });
      return Promise.reject(error);
    }
  );
};

setupInterceptors(api);
setupInterceptors(slowApi);