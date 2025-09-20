import axios from "axios";

const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL}/api/v1`,
  headers: { "Content-Type": "application/json" },
});

const TOKEN_KEY = "access_token";
const REFRESH_KEY = "refresh_token";

export function setTokens({ access, refresh }) {
  if (access) localStorage.setItem(TOKEN_KEY, access);
  if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
}
export function getAccessToken() {
  return localStorage.getItem(TOKEN_KEY);
}
export function clearTokens() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

// Adjunta el Bearer en cada request si hay token
api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let isRefreshing = false;
let subscribers = [];
function onRefreshed(newToken) {
  subscribers.forEach((cb) => cb(newToken));
  subscribers = [];
}
function addSubscriber(cb) {
  subscribers.push(cb);
}

// Refresh automático si el access expira (401)
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const { response, config } = error;
    if (response && response.status === 401 && !config._retry) {
      const refresh = localStorage.getItem(REFRESH_KEY);
      if (!refresh) {
        clearTokens();
        return Promise.reject(error);
      }
      if (isRefreshing) {
        return new Promise((resolve) => {
          addSubscriber((token) => {
            config.headers.Authorization = `Bearer ${token}`;
            resolve(api(config));
          });
        });
      }
      config._retry = true;
      isRefreshing = true;
      try {
        const { data } = await axios.post(
          `${import.meta.env.VITE_API_URL}/api/v1/auth/refresh/`,
          { refresh }
        );
        setTokens({ access: data.access });
        isRefreshing = false;
        onRefreshed(data.access);
        config.headers.Authorization = `Bearer ${data.access}`;
        return api(config);
      } catch (e) {
        isRefreshing = false;
        clearTokens();
        return Promise.reject(e);
      }
    }
    return Promise.reject(error);
  }
);

// ---- Funciones de API que usaremos ya mismo ----
export async function login(username, password) {
  const { data } = await api.post("/auth/login/", { username, password });
  setTokens({ access: data.access, refresh: data.refresh });
  return data.user; // {id, username, email, role}
}

// --- Registro de cliente (sin token) ---
export async function registerCliente(payload) {
  // OJO: baseURL ya incluye /api/v1, por eso aquí usamos "/auth/register/" (sin /api/v1)
  const { data } = await api.post("/auth/register/", payload);
  return data; // { id, username, email, role }
}

export async function me() {
  const { data } = await api.get("/me/");
  return data;
}
export async function listRestaurantes() {
  const { data } = await api.get("/restaurantes/");
  return data;
}
export async function mesasPorRestaurante(id) {
  const { data } = await api.get(`/restaurantes/${id}/mesas/`);
  return data;
}
export async function mesasDisponibles(id, start, end) {
  const { data } = await api.get(
    `/restaurantes/${id}/mesas-disponibles/`,
    { params: { start_time: start, end_time: end } }
  );
  return data;
}
export async function crearReserva({ restaurante, mesa, start_time, end_time }) {
  const { data } = await api.post("/reservas/", { restaurante, mesa, start_time, end_time });
  return data;
}

// --- Mis reservas del usuario autenticado ---
export async function misReservas() {
  const { data } = await api.get("/reservas/mias/");
  return data; // [{id, restaurante_nombre, mesa_numero, start_time, end_time, estado, ...}]
}

// --- Cancelar reserva (si está PENDIENTE y no empezó) ---
export async function cancelarReserva(id) {
  const { data } = await api.post(`/reservas/${id}/cancelar/`);
  return data;
}

// --- Reservas del restaurante del usuario (RECEPCIONISTA/GERENTE) ---
// Si pasas 'fecha' usa ese día (YYYY-MM-DD); si no, el backend toma hoy.
export async function reservasDeMiRestaurante(fecha) {
  const params = {};
  if (fecha) params.fecha = fecha;
  const { data } = await api.get("/recepcion/reservas/", { params });
  return data; // [{id, restaurante_nombre, mesa_numero, start_time, end_time, estado, ...}]
}

// --- Confirmar llegada (RECEPCIONISTA/GERENTE/ADMIN) ---
export async function confirmarReserva(id) {
  const { data } = await api.post(`/reservas/${id}/confirmar/`);
  return data; // reserva actualizada (estado: CONFIRMADA)
}

// --- Liberar por no-show (+15 min) (RECEPCIONISTA/GERENTE/ADMIN) ---
export async function liberarReserva(id) {
  const { data } = await api.post(`/reservas/${id}/liberar/`);
  return data; // reserva actualizada (estado: LIBERADA_NOSHOW)
}

// --- Crear recepcionista (GERENTE crea para su restaurante / ADMIN debe enviar restaurante_id) ---
export async function crearRecepcionista({ username, email, password, restaurante_id }) {
  const payload = { username, email, password };
  // Solo ADMIN necesita restaurante_id; si viene, lo incluimos.
  if (restaurante_id) payload.restaurante_id = restaurante_id;
  const { data } = await api.post("/usuarios/recepcionistas/", payload);
  return data; // { id, username, email, role, restaurante_id }
}

// --- Crear gerente (SOLO ADMIN; requiere restaurante_id) ---
export async function crearGerente({ username, email, password, restaurante_id }) {
  const payload = { username, email, password, restaurante_id };
  const { data } = await api.post("/usuarios/gerentes/", payload);
  return data; // { id, username, email, role: "GERENTE", restaurante_id }
}

// --- Crear restaurante (SOLO ADMIN) ---
export async function crearRestaurante({ nombre, direccion, telefono, horario_texto, activo = true }) {
  const payload = { nombre, direccion, telefono, horario_texto, activo };
  const { data } = await api.post("/restaurantes/", payload);
  return data; // { id, nombre, ... }
}

// --- Crear mesa (ADMIN en cualquier restaurante / GERENTE solo en su restaurante) ---
export async function crearMesa(restauranteId, { numero, capacidad, activa = true }) {
  const payload = { numero, capacidad, activa };
  const { data } = await api.post(`/restaurantes/${restauranteId}/mesas/`, payload);
  return data; // { id, restaurante, numero, capacidad, activa }
}

export default api;