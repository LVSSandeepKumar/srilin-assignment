import axios from "axios";

const TOKEN_URL = import.meta.env.VITE_DIGIKEY_TOKEN_URL || "https://sandbox-api.digikey.com/v1/oauth2/token";
const CLIENT_ID = import.meta.env.VITE_DIGIKEY_CLIENT_ID;
const CLIENT_SECRET =
  import.meta.env.VITE_DIGIKEY_CLIENT_SECRET;

const ACCESS_TOKEN_KEY = "accessToken";
const TOKEN_EXPIRY_KEY = "accessTokenExpiresAt";

/**
 * Centralized API client configured with Vite env variable.
 * Update VITE_API_BASE_URL in your .env file to point to your backend.
 */
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
  headers: {
    "X-DIGIKEY-Client-Id": CLIENT_ID,
    Authorization: `Bearer ${getStoredToken()}`,
    // "Authorization": `Bearer J8NQzgcPi2RYUbx4Ym5x7Trk98OA`
  },
  timeout: 30000,
});

// Shared promise so parallel requests don't trigger multiple token calls
let pendingTokenPromise = null;

function getStoredToken() {
  const token = localStorage.getItem(ACCESS_TOKEN_KEY);
  const expiresAt = Number(localStorage.getItem(TOKEN_EXPIRY_KEY) || 0);
  if (!token || Date.now() >= expiresAt) {
    return null;
  }
  return token;
}

function clearStoredToken() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(TOKEN_EXPIRY_KEY);
}

/**
 * Uses a bare axios.post call (not apiClient) to avoid infinite interceptor loops.
 */
export async function fetchAccessToken() {
  if (pendingTokenPromise) {
    return pendingTokenPromise;
  }

  const params = new URLSearchParams();
  params.append("client_id", CLIENT_ID);
  params.append("client_secret", CLIENT_SECRET);
  params.append("grant_type", "client_credentials");

  pendingTokenPromise = axios
    .post(TOKEN_URL, params, {
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
    })
    .then(({ data }) => {
      const accessToken = data.access_token;
      // Subtract 30s buffer so the token refreshes slightly before it expires
      const expiresInMs = Math.max((Number(data.expires_in) || 599) - 30, 0) * 1000;

      localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
      localStorage.setItem(TOKEN_EXPIRY_KEY, String(Date.now() + expiresInMs));

      return accessToken;
    })
    .finally(() => {
      pendingTokenPromise = null;
    });

  return pendingTokenPromise;
}

// Request interceptor: attach valid Bearer token (fetching one if missing/expired)
apiClient.interceptors.request.use(
  async (config) => {
    let token = getStoredToken();
    if (!token) {
      token = await fetchAccessToken();
    }

    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor: refresh token once on 401 and retry the failed request
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;
      clearStoredToken();

      const newToken = await fetchAccessToken();
      originalRequest.headers = originalRequest.headers || {};
      originalRequest.headers.Authorization = `Bearer ${newToken}`;

      return apiClient(originalRequest);
    }

    return Promise.reject(error);
  },
);

/**
 * Fetch product catalog items.
 * Backend endpoint expected: GET /api/products?search=<query>
 */
export async function fetchProducts(searchQuery = "") {
  const { data } = await apiClient.get("/products", {
    params: searchQuery ? { search: searchQuery } : undefined,
  });
  return Array.isArray(data) ? data : (data?.data ?? []);
}

export async function searchProducts(searchQuery = "") {
  const { data } = await apiClient.post(
    `/products/v4/search/keyword?includes=${searchQuery}`,
    { Keywords: searchQuery, Limit: 5, Offset: 0 },
    {
      headers: {
        "X-DIGIKEY-Locale-Site": "IN",
        "X-DIGIKEY-Locale-Currency": "INR",
        "X-DIGIKEY-Locale-Language": "en",
      },
    },
  );
  return data;
}

/**
 * Upload an Excel file (.xlsx, .xls, .csv) to the backend.
 * Backend endpoint expected: POST /api/products/upload (multipart/form-data, key: "file")
 *
 * Expected response shape:
 * {
 *   uploadId: string,
 *   fileName: string,
 *   uploadedAt: string,
 *   columns: string[],
 *   rows: Array<Record<string, any>>
 * }
 */
export async function uploadExcelFile(file) {
  const formData = new FormData();
  formData.append("file", file);

  const { data } = await apiClient.post("/products/upload", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  // Normalize response in case backend returns a plain array of rows
  if (Array.isArray(data)) {
    const columns = data.length > 0 ? Object.keys(data[0]) : [];
    return {
      uploadId: `upload-${Date.now()}`,
      fileName: file.name,
      uploadedAt: new Date().toISOString(),
      columns,
      rows: data,
    };
  }

  const rows = Array.isArray(data?.rows) ? data.rows : Array.isArray(data?.data) ? data.data : [];
  const columns =
    Array.isArray(data?.columns) && data.columns.length > 0
      ? data.columns
      : rows.length > 0
        ? Object.keys(rows[0])
        : [];

  return {
    uploadId: data?.uploadId || `upload-${Date.now()}`,
    fileName: data?.fileName || file.name,
    uploadedAt: data?.uploadedAt || new Date().toISOString(),
    columns,
    rows,
  };
}

/**
 * Fetch previously uploaded Excel data by uploadId (optional persistence on refresh).
 * Backend endpoint expected: GET /api/products/uploads/:uploadId
 */
export async function fetchUploadedExcelData(uploadId) {
  const { data } = await apiClient.get(`/products/uploads/${uploadId}`);
  return data;
}
