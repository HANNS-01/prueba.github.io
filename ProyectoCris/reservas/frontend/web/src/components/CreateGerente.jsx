import { useState } from "react";
import { useAuth } from "../auth";
import { crearGerente } from "../api/client";

export default function CreateGerente() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [username, setU] = useState("");
  const [email, setE] = useState("");
  const [password, setP] = useState("");
  const [restauranteId, setR] = useState("");

  const [loading, setL] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [fieldErr, setFieldErr] = useState({}); // errores por campo

  function clearErrors() {
    setErr("");
    setMsg("");
    setFieldErr({});
  }

  async function onSubmit(e) {
    e.preventDefault();
    clearErrors();
    // Validaciones rápidas en cliente
    const fe = {};
    if (!username.trim()) fe.username = "Obligatorio.";
    if (password.length < 6) fe.password = "Mínimo 6 caracteres.";
    if (!restauranteId) fe.restaurante_id = "Obligatorio.";
    if (Object.keys(fe).length) {
      setFieldErr(fe);
      setErr("Revisa los campos marcados.");
      return;
    }

    setL(true);
    try {
      const res = await crearGerente({
        username,
        email,
        password,
        restaurante_id: Number(restauranteId),
      });
      setMsg(`✅ Gerente creado: ${res.username} (restaurante_id: ${res.restaurante_id})`);
      setU(""); setE(""); setP(""); setR("");
    } catch (e) {
      // Extrae errores del backend (DRF) y los muestra junto a cada campo
      const d = e?.response?.data;
      if (d && typeof d === "object") {
        const be = {};
        if (d.username) be.username = Array.isArray(d.username) ? d.username.join(" ") : String(d.username);
        if (d.email) be.email = Array.isArray(d.email) ? d.email.join(" ") : String(d.email);
        if (d.password) be.password = Array.isArray(d.password) ? d.password.join(" ") : String(d.password);
        if (d.restaurante_id) be.restaurante_id = Array.isArray(d.restaurante_id) ? d.restaurante_id.join(" ") : String(d.restaurante_id);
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
    return <p style={{ color: "crimson" }}>Solo ADMIN puede crear gerentes.</p>;
  }

  const help = { color: "crimson", margin: "4px 0 0 0", fontSize: 12 };

  return (
    <div style={{ fontFamily: "sans-serif", maxWidth: 420 }}>
      <h3>Crear gerente (ADMIN)</h3>
      <form onSubmit={onSubmit} noValidate>
        <label>Usuario<br/>
          <input value={username} onChange={(e) => { setU(e.target.value); clearErrors(); }} required />
        </label>
        {fieldErr.username && <p style={help}>{fieldErr.username}</p>}
        <br/><br/>

        <label>Email<br/>
          <input type="email" value={email} onChange={(e) => { setE(e.target.value); clearErrors(); }} />
        </label>
        {fieldErr.email && <p style={help}>{fieldErr.email}</p>}
        <br/><br/>

        <label>Contraseña<br/>
          <input type="password" value={password} onChange={(e) => { setP(e.target.value); clearErrors(); }} required />
        </label>
        {fieldErr.password && <p style={help}>{fieldErr.password}</p>}
        <br/><br/>

        <label>Restaurante ID<br/>
          <input type="number" value={restauranteId} onChange={(e) => { setR(e.target.value); clearErrors(); }} required />
        </label>
        {fieldErr.restaurante_id && <p style={help}>{fieldErr.restaurante_id}</p>}
        <br/><br/>

        <button type="submit" disabled={loading}>
          {loading ? "Creando…" : "Crear gerente"}
        </button>
      </form>

      {msg && <p style={{ color: "#0a7" }}>{msg}</p>}
      {err && <p style={{ color: "crimson" }}>{err}</p>}
    </div>
  );
}