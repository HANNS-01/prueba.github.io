import { useEffect, useState } from "react";
import { useAuth } from "../auth";
import { reservasDeMiRestaurante, confirmarReserva, liberarReserva } from "../api/client";

function fmt(dt) {
  try { return new Date(dt).toLocaleString(); } catch { return dt; }
}

const MARGEN_MINUTOS = 15; // debe coincidir con el backend

export default function RecepcionDashboard() {
  const { user } = useAuth();
  const [fecha, setFecha] = useState(() => new Date().toISOString().slice(0,10)); // YYYY-MM-DD
  const [items, setItems] = useState([]);
  const [loading, setL] = useState(false);
  const [error, setE] = useState("");
  const [msg, setMsg] = useState("");

  const isAllowed = ["RECEPCIONISTA", "GERENTE", "ADMIN"].includes(user?.role);

  async function load() {
    setE(""); setMsg(""); setL(true);
    try {
      const data = await reservasDeMiRestaurante(fecha);
      setItems(data);
    } catch {
      setE("No se pudieron cargar las reservas.");
    } finally {
      setL(false);
    }
  }

  useEffect(() => { if (isAllowed) load(); }, []); // primera carga

  async function onConfirm(id) {
    setE(""); setMsg("");
    try {
      const r = await confirmarReserva(id);
      setMsg(`Reserva ${r.id} confirmada.`);
      await load();
    } catch {
      setE("No se pudo confirmar. (Solo PENDIENTE y de tu restaurante).");
    }
  }

  async function onLiberar(id) {
    setE(""); setMsg("");
    try {
      const r = await liberarReserva(id);
      setMsg(`Reserva ${r.id} liberada por no-show.`);
      await load();
    } catch {
      setE(`No se pudo liberar. (Debe ser PENDIENTE y haber pasado ${MARGEN_MINUTOS} min).`);
    }
  }

  if (!isAllowed) {
    return <p style={{ color: "crimson" }}>Solo RECEPCIONISTA / GERENTE (o ADMIN) pueden ver este panel.</p>;
  }

  const now = new Date();

  return (
    <div style={{ fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", alignItems: "end", gap: 12, marginBottom: 12 }}>
        <label>Fecha<br/>
          <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </label>
        <button onClick={load} disabled={loading}>Buscar</button>
      </div>

      {msg && <p style={{ color: "#0a7" }}>{msg}</p>}
      {loading && <p>Cargando…</p>}
      {error && <p style={{ color: "crimson" }}>{error}</p>}

      {!loading && !error && (
        items.length ? (
          <div style={{ overflowX: "auto" }}>
            <table style={{ borderCollapse: "collapse", minWidth: 980 }}>
              <thead>
                <tr>
                  <th style={th}>ID</th>
                  <th style={th}>Restaurante</th>
                  <th style={th}>Mesa</th>
                  <th style={th}>Inicio</th>
                  <th style={th}>Fin</th>
                  <th style={th}>Estado</th>
                  <th style={th}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {items.map(r => {
                  const start = new Date(r.start_time);
                  const canConfirm = r.estado === "PENDIENTE";
                  const canLiberar = r.estado === "PENDIENTE" && (now - start) / 60000 >= MARGEN_MINUTOS;
                  return (
                    <tr key={r.id}>
                      <td style={td}>{r.id}</td>
                      <td style={td}>{r.restaurante_nombre}</td>
                      <td style={td}>Mesa {r.mesa_numero}</td>
                      <td style={td}>{fmt(r.start_time)}</td>
                      <td style={td}>{fmt(r.end_time)}</td>
                      <td style={td}>{r.estado}</td>
                      <td style={td}>
                        <button onClick={() => onConfirm(r.id)} disabled={!canConfirm} style={{ marginRight: 8 }}>
                          Confirmar
                        </button>
                        <button onClick={() => onLiberar(r.id)} disabled={!canLiberar}>
                          Liberar no-show
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p>No hay reservas para esa fecha.</p>
        )
      )}
    </div>
  );
}

const th = { textAlign: "left", padding: 8, borderBottom: "1px solid #ddd" };
const td = { padding: 8, borderBottom: "1px solid #f0f0f0" };