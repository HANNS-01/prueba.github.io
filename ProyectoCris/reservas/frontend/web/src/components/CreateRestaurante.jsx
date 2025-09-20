import { useState } from "react";
import { useAuth } from "../auth";
import { crearRestaurante } from "../api/client";

export default function CreateRestaurante() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [nombre, setNombre] = useState("");
  const [direccion, setDireccion] = useState("");
  const [telefono, setTelefono] = useState("");
  const [horario, setHorario] = useState("");
  const [activo, setActivo] = useState(true);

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
    if (!nombre.trim()) fe.nombre = "Obligatorio.";
    if (Object.keys(fe).length) {
      setFieldErr(fe);
      setErr("Revisa los campos marcados.");
      return;
    }

    setL(true);
    try {
      const res = await crearRestaurante({
        nombre,
        direccion,
        telefono,
        horario_texto: horario,
        activo,
      });
      setMsg(`✅ Restaurante creado: ${res.nombre} (id ${res.id})`);
      setNombre(""); setDireccion(""); setTelefono(""); setHorario(""); setActivo(true);
    } catch (e) {
      const d = e?.response?.data;
      if (d && typeof d === "object") {
        const be = {};
        if (d.nombre) be.nombre = Array.isArray(d.nombre) ? d.nombre.join(" ") : String(d.nombre);
        if (d.direccion) be.direccion = Array.isArray(d.direccion) ? d.direccion.join(" ") : String(d.direccion);
        if (d.telefono) be.telefono = Array.isArray(d.telefono) ? d.telefono.join(" ") : String(d.telefono);
        if (d.horario_texto) be.horario = Array.isArray(d.horario_texto) ? d.horario_texto.join(" ") : String(d.horario_texto);
        setFieldErr(be);
        setErr(d.detail ? String(d.detail) : "No se pudo crear. Revisa los errores.");
      } else {
        setErr("No se pudo crear (conexión o backend).");
      }
    } finally {
      setL(false);
    }
  }

  if (!isAdmin) {
    return <p style={{ color: "crimson" }}>Solo ADMIN puede crear restaurantes.</p>;
  }

  const help = { color: "crimson", margin: "4px 0 0 0", fontSize: 12 };

  return (
    <div style={{ fontFamily: "sans-serif", maxWidth: 520 }}>
      <h3>Crear restaurante (ADMIN)</h3>
      <form onSubmit={onSubmit} noValidate>
        <label>Nombre*<br/>
          <input value={nombre} onChange={(e) => { setNombre(e.target.value); clearErrors(); }} required />
        </label>
        {fieldErr.nombre && <p style={help}>{fieldErr.nombre}</p>}
        <br/><br/>

        <label>Dirección<br/>
          <input value={direccion} onChange={(e) => { setDireccion(e.target.value); clearErrors(); }} />
        </label>
        {fieldErr.direccion && <p style={help}>{fieldErr.direccion}</p>}
        <br/><br/>

        <label>Teléfono<br/>
          <input value={telefono} onChange={(e) => { setTelefono(e.target.value); clearErrors(); }} />
        </label>
        {fieldErr.telefono && <p style={help}>{fieldErr.telefono}</p>}
        <br/><br/>

        <label>Horario (texto libre)<br/>
          <input value={horario} onChange={(e) => { setHorario(e.target.value); clearErrors(); }} placeholder="L-D 12:00-22:00" />
        </label>
        {fieldErr.horario && <p style={help}>{fieldErr.horario}</p>}
        <br/><br/>

        <label style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <input type="checkbox" checked={activo} onChange={(e) => { setActivo(e.target.checked); clearErrors(); }} />
          Activo
        </label>
        <br/><br/>

        <button type="submit" disabled={loading}>
          {loading ? "Creando…" : "Crear restaurante"}
        </button>
      </form>

      {msg && <p style={{ color: "#0a7" }}>{msg}</p>}
      {err && <p style={{ color: "crimson" }}>{err}</p>}
    </div>
  );
}