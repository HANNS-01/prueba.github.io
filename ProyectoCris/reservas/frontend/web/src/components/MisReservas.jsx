import { useEffect, useState } from "react";
import { misReservas, cancelarReserva } from "../api/client";

function fmt(dt) {
  try {
    return new Date(dt).toLocaleString();
  } catch {
    return dt;
  }
}

export default function MisReservas() {
  const [items, setItems] = useState([]);
  const [loading, setL] = useState(true);
  const [error, setE] = useState("");
  const [msg, setMsg] = useState("");

  async function load() {
    setE(""); setMsg(""); setL(true);
    try {
      const data = await misReservas();
      setItems(data);
    } catch {
      setE("No se pudieron cargar tus reservas.");
    } finally {
      setL(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function onCancel(id) {
    setE(""); setMsg("");
    try {
      const r = await cancelarReserva(id);
      setMsg(`Reserva ${r.id} cancelada.`);
      // Refresca la lista
      await load();
    } catch {
      setE("No se pudo cancelar (solo PENDIENTE y antes de la hora de inicio).");
    }
  }

  if (loading) return <p>Cargando…</p>;
  if (error) return <p style={{ color: "crimson" }}>{error}</p>;
  if (!items.length) return <p>No tienes reservas.</p>;

  const now = new Date();

  return (
    <div style={{ fontFamily: "sans-serif" }}>
      {msg && <p style={{ color: "#0a7" }}>{msg}</p>}
      <div style={{ overflowX: "auto" }}>
        <table style={{ borderCollapse: "collapse", minWidth: 720 }}>
          <thead>
            <tr>
              <th style={{ textAlign: "left", padding: 8, borderBottom: "1px solid #ddd" }}>ID</th>
              <th style={{ textAlign: "left", padding: 8, borderBottom: "1px solid #ddd" }}>Restaurante</th>
              <th style={{ textAlign: "left", padding: 8, borderBottom: "1px solid #ddd" }}>Mesa</th>
              <th style={{ textAlign: "left", padding: 8, borderBottom: "1px solid #ddd" }}>Inicio</th>
              <th style={{ textAlign: "left", padding: 8, borderBottom: "1px solid #ddd" }}>Fin</th>
              <th style={{ textAlign: "left", padding: 8, borderBottom: "1px solid #ddd" }}>Estado</th>
              <th style={{ textAlign: "left", padding: 8, borderBottom: "1px solid #ddd" }}>Acción</th>
            </tr>
          </thead>
          <tbody>
            {items.map((r) => {
              const canCancel = r.estado === "PENDIENTE" && new Date(r.start_time) > now;
              return (
                <tr key={r.id}>
                  <td style={{ padding: 8, borderBottom: "1px solid #f0f0f0" }}>{r.id}</td>
                  <td style={{ padding: 8, borderBottom: "1px solid #f0f0f0" }}>{r.restaurante_nombre}</td>
                  <td style={{ padding: 8, borderBottom: "1px solid #f0f0f0" }}>Mesa {r.mesa_numero}</td>
                  <td style={{ padding: 8, borderBottom: "1px solid #f0f0f0" }}>{fmt(r.start_time)}</td>
                  <td style={{ padding: 8, borderBottom: "1px solid #f0f0f0" }}>{fmt(r.end_time)}</td>
                  <td style={{ padding: 8, borderBottom: "1px solid #f0f0f0" }}>{r.estado}</td>
                  <td style={{ padding: 8, borderBottom: "1px solid #f0f0f0" }}>
                    <button onClick={() => onCancel(r.id)} disabled={!canCancel}>
                      Cancelar
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}