import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

const {
  API_BASE_URL,
  API_LOGIN_PATH = "/api/auth/login",
  API_REGISTER_PATH = "/api/auth/register",
  API_PRODUCTS_PATH = "/api/products"
} = process.env;

if (!API_BASE_URL) {
  console.error("❌ Defina API_BASE_URL no .env (ex: http://localhost:3000)");
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000
});

export async function apiLogin({ email, password }) {
  const { data } = await api.post(API_LOGIN_PATH, { email, password });
  // mapeia diferentes formatos possíveis de token
  const token =
    data?.access_token ||        // ✅ seu backend
    data?.token ||
    data?.accessToken ||
    data?.jwt ||
    data?.data?.token ||
    null;

  const refreshToken =
    data?.refresh_token ||
    data?.refreshToken ||
    null;

  const user = data?.user || null;

  return { token, refreshToken, user, raw: data };
}

export async function apiRegister({ name, email, password }) {
  const { data } = await api.post(API_REGISTER_PATH, { name, email, password });

  const token =
    data?.access_token ||
    data?.token ||
    data?.accessToken ||
    data?.jwt ||
    data?.data?.token ||
    null;

  const refreshToken =
    data?.refresh_token ||
    data?.refreshToken ||
    null;

  const user = data?.user || null;

  return { token, refreshToken, user, raw: data };
}

export async function apiGetProducts(token) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const { data } = await api.get(API_PRODUCTS_PATH, { headers });
  return data;
}
