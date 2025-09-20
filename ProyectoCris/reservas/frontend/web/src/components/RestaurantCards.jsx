import { useEffect, useState } from "react";
import { listRestaurantes } from "../api/client";

export default function RestaurantCards({ onSelect, onlyMine = false, mineId }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const data = await listRestaurantes();
        let arr = Array.isArray(data) ? data : (data?.results || []);

        // Si solo debe verse el restaurante del usuario, filtramos por su ID.
        if (onlyMine) {
          //arr = mineId ? arr.filter((r) => r.id === mineId) : [];
          arr = mineId ? arr.filter((r) => Number(r.id) === Number(mineId)) : [];
        }

        if (alive) setItems(arr);
      } catch {
        if (alive) setError("No se pudo cargar restaurantes.");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [onlyMine, mineId]);

  if (loading) return <p style={{ padding: 20 }}>Cargando restaurantes…</p>;
  if (error) return <p style={{ padding: 20, color: "crimson" }}>{error}</p>;
  if (onlyMine && !mineId) return <p style={{ padding: 20 }}>No tienes restaurante asignado.</p>;
  if (!items.length) return <p style={{ padding: 20 }}>No hay restaurantes.</p>;

  return (
    <div
      style={{
        display: "grid",
        gap: 16,
        gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
        padding: 20,
        fontFamily: "sans-serif",
      }}
    >
      {items.map((r) => (
        <div
          key={r.id}
          style={{
            border: "1px solid #eee",
            borderRadius: 12,
            padding: 16,
            boxShadow: "0 2px 6px rgba(0,0,0,0.06)",
            cursor: "pointer",
          }}
          onClick={() => onSelect?.(r)}
        >
          <h3 style={{ margin: "0 0 8px 0" }}>{r.nombre}</h3>
          {r.direccion && <p style={{ margin: "4px 0" }}>📍 {r.direccion}</p>}
          {r.telefono && <p style={{ margin: "4px 0" }}>☎️ {r.telefono}</p>}
          {r.horario_texto && <p style={{ margin: "4px 0" }}>🕒 {r.horario_texto}</p>}
          <div style={{ marginTop: 12 }}>
            <button style={{ padding: "8px 12px", borderRadius: 8, cursor: "pointer" }}>
              Ver mesas
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}