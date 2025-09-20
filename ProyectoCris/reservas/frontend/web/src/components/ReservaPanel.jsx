import { useState } from "react";
import { mesasDisponibles, crearReserva } from "../api/client";

function isoFor(dateStr, timeStr, plusHours = 0) {
  // Construye un ISO en UTC (Z) a partir de fecha y hora locales del navegador
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);
  const dt = new Date(y, m - 1, d, hh, mm || 0, 0);
  if (plusHours) dt.setHours(dt.getHours() + plusHours);
  return dt.toISOString(); // ej: 2025-09-14T21:00:00.000Z
}

export default function ReservaPanel({ restaurante, onBack }) {
  const [date, setDate] = useState(() => {
    const t = new Date();
    return t.toISOString().slice(0, 10); // YYYY-MM-DD
  });
  const [time, setTime] = useState("19:00"); // por defecto 7pm
  const [mesas, setMesas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  async function buscar() {
    setMsg(""); setError(""); setMesas([]); setLoading(true);
    try {
      const start = isoFor(date, time, 0);
      const end = isoFor(date, time, 1); // 1 hora
      const data = await mesasDisponibles(restaurante.id, start, end);
      setMesas(data);
      if (!data.length) setMsg("No hay mesas disponibles para ese horario.");
    } catch (e) {
      setError("No se pudo consultar la disponibilidad.");
    } finally {
      setLoading(false);
    }
  }

  async function reservar(mesaId) {
    setMsg(""); setError(""); setLoading(true);
    try {
      const start = isoFor(date, time, 0);
      const end = isoFor(date, time, 1);
      const r = await crearReserva({
        restaurante: restaurante.id,
        mesa: mesaId,
        start_time: start,
        end_time: end,
      });
      setMsg(`✅ Reserva creada (id ${r.id}) en mesa ${r.mesa_numero}.`);
    } catch (e) {
      setError("No se pudo crear la reserva (¿choque de horario?).");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ fontFamily: "sans-serif" }}>
      <button onClick={onBack} style={{ marginBottom: 12 }}>← Volver</button>
      <h3 style={{ marginTop: 0 }}>{restaurante.nombre}</h3>
      {restaurante.direccion && <p>📍 {restaurante.direccion}</p>}

      <div style={{ display: "flex", gap: 12, alignItems: "end", margin: "12px 0" }}>
        <label>Fecha<br/>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label>Hora (inicio)<br/>
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </label>
        <button onClick={buscar} disabled={loading}>Buscar mesas</button>
      </div>

      {loading && <p>Cargando…</p>}
      {error && <p style={{ color: "crimson" }}>{error}</p>}
      {msg && <p style={{ color: "#0a7" }}>{msg}</p>}

      {!!mesas.length && (
        <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fill,minmax(220px,1fr))" }}>
          {mesas.map((m) => (
            <div key={m.id} style={{ border: "1px solid #eee", borderRadius: 10, padding: 12 }}>
              <b>Mesa {m.numero}</b>
              <p style={{ margin: "6px 0" }}>Capacidad: {m.capacidad}</p>
              <button onClick={() => reservar(m.id)} disabled={loading}>
                Reservar (1h)
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}