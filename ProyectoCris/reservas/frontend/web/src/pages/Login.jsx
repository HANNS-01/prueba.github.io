import { useState } from "react";
import { useAuth } from "../auth";
import { login as apiLogin, clearTokens, registerCliente } from "../api/client";
import { useNavigate } from "react-router-dom";

const ROLES = ["CLIENTE", "RECEPCIONISTA", "GERENTE", "ADMIN"];
const LABEL = {
  CLIENTE: "Cliente",
  RECEPCIONISTA: "Recepcionista",
  GERENTE: "Gerente",
  ADMIN: "Admin",
};

export default function Login() {
  const { setUser } = useAuth();
  const navigate = useNavigate();

  // Login state
  const [role, setRole] = useState("CLIENTE");
  const [username, setU] = useState("");
  const [password, setP] = useState("");
  const [loading, setL] = useState(false);
  const [error, setError] = useState("");

  // Register state
  const [isRegister, setIsRegister] = useState(false);
  const [rUsername, setRUsername] = useState("");
  const [rEmail, setREmail] = useState("");
  const [rPassword, setRPassword] = useState("");
  const [rFirst, setRFirst] = useState("");
  const [rLast, setRLast] = useState("");
  const [rCedula, setRCedula] = useState("");

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setL(true);
    try {
      const user = await apiLogin(username, password); // {id, username, email, role}
      if (user.role !== role) {
        clearTokens();
        setError(
          `Tu cuenta tiene rol "${LABEL[user.role]}", pero elegiste "${LABEL[role]}". ` +
          `Elige el rol correcto para entrar.`
        );
        return;
      }
      setUser(user);
      navigate("/", { replace: true });
    } catch (e) {
      const msg =
        e?.response?.data?.detail ||
        "No se pudo iniciar sesión. Verifica usuario/clave.";
      setError(String(msg));
    } finally {
      setL(false);
    }
  }

  async function onRegister(e) {
    e.preventDefault();
    setError("");
    setL(true);
    try {
      await registerCliente({
        username: rUsername,
        email: rEmail,
        password: rPassword,
        first_name: rFirst,
        last_name: rLast,
        cedula: rCedula,
      });
      // Auto-login después de registrar
      const user = await apiLogin(rUsername, rPassword);
      setUser(user);
      navigate("/", { replace: true });
    } catch (e) {
      const msg =
        e?.response?.data?.detail ||
        (e?.response?.data && Object.values(e.response.data).flat().join(" ")) ||
        "No se pudo registrar.";
      setError(String(msg));
    } finally {
      setL(false);
    }
  }

  return (
    <div style={{ padding: 24, fontFamily: "sans-serif", maxWidth: 420, margin: "40px auto" }}>
      <h2 style={{ marginTop: 0 }}>Iniciar sesión</h2>

      <form onSubmit={onSubmit} noValidate>
        <label>
          Rol con el que deseas entrar<br />
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            {ROLES.map((r) => (
              <option key={r} value={r}>{LABEL[r]}</option>
            ))}
          </select>
        </label>
        <br /><br />

        <label>
          Usuario<br />
          <input value={username} onChange={(e) => setU(e.target.value)} required />
        </label>
        <br /><br />

        <label>
          Contraseña<br />
          <input type="password" value={password} onChange={(e) => setP(e.target.value)} required />
        </label>
        <br /><br />

        <button type="submit" disabled={loading}>
          {loading ? "Ingresando…" : "Ingresar"}
        </button>

        {/* Toggle registro + panel animado */}
        <div style={{ marginTop: 8 }}>
          <button
            type="button"
            onClick={() => setIsRegister((v) => !v)}
            style={{ marginTop: 8, marginLeft: 0 }}
          >
            {isRegister ? "Ya tengo cuenta" : "Crear cuenta"}
          </button>

          <div
            style={{
              overflow: "hidden",
              maxHeight: isRegister ? 700 : 0,
              opacity: isRegister ? 1 : 0,
              transition: "max-height 300ms ease, opacity 300ms ease",
            }}
          >
            <div
              style={{
                marginTop: 12,
                padding: 16,
                border: "1px solid #e8e8e8",
                borderRadius: 12,
                boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
                background: "#fff",
              }}
            >
              <h4 style={{ margin: "0 0 10px", fontSize: 18 }}>Crear cuenta</h4>

              <label>Usuario<br />
                <input
                  value={rUsername}
                  onChange={(e) => setRUsername(e.target.value)}
                  placeholder="usuario"
                  required
                  style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #ddd" }}
                />
              </label>
              <br /><br />

              <label>Email<br />
                <input
                  type="email"
                  value={rEmail}
                  onChange={(e) => setREmail(e.target.value)}
                  placeholder="email@ejemplo.com"
                  style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #ddd" }}
                />
              </label>
              <br /><br />

              <label>Contraseña<br />
                <input
                  type="password"
                  value={rPassword}
                  onChange={(e) => setRPassword(e.target.value)}
                  placeholder="mín. 8 caracteres"
                  required
                  style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #ddd" }}
                />
              </label>
              <br /><br />

              <div style={{ display: "flex", gap: 8 }}>
                <label style={{ flex: 1 }}>Nombres<br />
                  <input
                    value={rFirst}
                    onChange={(e) => setRFirst(e.target.value)}
                    placeholder="Nombres"
                    style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #ddd" }}
                  />
                </label>
                <label style={{ flex: 1 }}>Apellidos<br />
                  <input
                    value={rLast}
                    onChange={(e) => setRLast(e.target.value)}
                    placeholder="Apellidos"
                    style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #ddd" }}
                  />
                </label>
              </div>
              <br />

              <label>Cédula<br />
                <input
                  value={rCedula}
                  onChange={(e) => setRCedula(e.target.value)}
                  placeholder="Solo números"
                  required
                  style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #ddd" }}
                />
              </label>
              <br />

              <button
                type="button"
                onClick={onRegister}
                disabled={loading}
                style={{ marginTop: 10, padding: "10px 12px", borderRadius: 10, cursor: "pointer" }}
              >
                Crear cuenta y entrar
              </button>
            </div>
          </div>
        </div>

        {error && (
          <p style={{ color: "crimson", marginTop: 12 }}>{error}</p>
        )}
      </form>

      <div style={{ marginTop: 16, fontSize: 12, color: "#555" }}>
        <b>Pruebas:</b>
        <div>• Cliente → <code>cliente1</code> / <code>CLIENTE123!</code></div>
        <div>• Recepcionista → <code>recep2</code> / <code>RECEP234!</code></div>
        <div>• Admin → <code>volko</code> / <code>545999</code> (o la que configuraste)</div>
      </div>
    </div>
  );
}