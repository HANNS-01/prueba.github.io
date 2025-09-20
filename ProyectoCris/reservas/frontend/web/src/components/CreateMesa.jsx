import { useState } from "react";
import { useAuth } from "../auth";
import { crearMesa } from "../api/client";

export default function CreateMesa() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const isGerente = user?.role === "GERENTE";

  // Para ADMIN elige restaurante; para GERENTE se fija al suyo
  const [restauranteId, setRestauranteId] = useState(
   isGerente ? user?.restaurante_id ?? "" : ""
 );

  const [numero, setNumero] = useState("");
  const [capacidad, setCapacidad] = useState(2);
  const [activa, setActiva] = useState(true);

  const [loading, setL] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [fieldErr, setFieldErr] = useState({});

  function clearErrors() {
    setMsg(""); setErr(""); setFieldErr({});
  }

  async function onSubmit(e) {
    e.preventDefault();
    clearErrors();

    const fe = {};
    if (isAdmin && !restauranteId) fe.restaurante = "Obligatorio para ADMIN.";
    if (!numero.trim()) fe.numero = "Obligatorio.";
    const cap = Number(capacidad);
    if (!Number.isFinite(cap) || cap <= 0) fe.capacidad = "Debe ser un número > 0.";
    if (Object.keys(fe).length) {
      setFieldErr(fe);
      setErr("Revisa los campos marcados.");
      return;
    }

    const rid = isAdmin ? Number(restauranteId) : user?.restaurante_id;
    if (isGerente && !rid) {
      setErr("Tu usuario GERENTE no tiene restaurante asignado.");
      return;
    }

    setL(true);
    try {
      const res = await crearMesa(rid, { numero, capacidad: cap, activa });
      setMsg(`✅ Mesa creada: ${res.numero} (capacidad ${res.capacidad}) en restaurante ${res.restaurante}`);
      setNumero("");
      setCapacidad(2);
      setActiva(true);
      if (isAdmin) setRestauranteId("");
    } catch (e) {
      const d = e?.response?.data;
      if (d && typeof d === "object") {
        const be = {};
        if (d.numero) be.numero = Array.isArray(d.numero) ? d.numero.join(" ") : String(d.numero);
        if (d.capacidad) be.capacidad = Array.isArray(d.capacidad) ? d.capacidad.join(" ") : String(d.capacidad);
        if (d.detail) setErr(String(d.detail));
        setFieldErr(be);
        if (!d.detail) setErr("No se pudo crear la mesa. Revisa los errores.");
      } else {
        setErr("No se pudo crear (conexión o backend).");
      }
    } finally {
      setL(false);
    }
  }

  if (!isAdmin && !isGerente) {
    return <p style={{ color: "crimson" }}>Solo ADMIN o GERENTE pueden crear mesas.</p>;
  }

  const help = { color: "crimson", margin: "4px 0 0 0", fontSize: 12 };

  return (
    <div style={{ fontFamily: "sans-serif", maxWidth: 520 }}>
      <h3>Crear mesa ({isAdmin ? "ADMIN" : "GERENTE"})</h3>
      <form onSubmit={onSubmit} noValidate>
        {isAdmin && (
          <>
            <label>Restaurante ID<br/>
              <input
                type="number"
                value={restauranteId}
                onChange={(e) => { setRestauranteId(e.target.value); clearErrors(); }}
                required
              />
            </label>
            {fieldErr.restaurante && <p style={help}>{fieldErr.restaurante}</p>}
            <br/><br/>
          </>
        )}

        {isGerente && (
          <p style={{ fontSize: 14, marginTop: 0 }}>
            Restaurante asignado: <b>{user?.restaurante_id ?? "—"}</b>
          </p>
        )}

        <label>Número de mesa<br/>
          <input value={numero} onChange={(e) => { setNumero(e.target.value); clearErrors(); }} required />
        </label>
        {fieldErr.numero && <p style={help}>{fieldErr.numero}</p>}
        <br/><br/>

        <label>Capacidad<br/>
          <input
            type="number"
            min="1"
            value={capacidad}
            onChange={(e) => { setCapacidad(e.target.value); clearErrors(); }}
            required
          />
        </label>
        {fieldErr.capacidad && <p style={help}>{fieldErr.capacidad}</p>}
        <br/><br/>

        <label style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <input type="checkbox" checked={activa} onChange={(e) => { setActiva(e.target.checked); clearErrors(); }} />
          Activa
        </label>
        <br/><br/>

        <button type="submit" disabled={loading}>
          {loading ? "Creando…" : "Crear mesa"}
        </button>
      </form>

      {msg && <p style={{ color: "#0a7" }}>{msg}</p>}
      {err && <p style={{ color: "crimson" }}>{err}</p>}
    </div>
  );
}