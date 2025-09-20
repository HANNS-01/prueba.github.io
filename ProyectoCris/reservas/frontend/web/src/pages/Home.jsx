import { useState } from "react";
import { useAuth } from "../auth";
import RestaurantCards from "../components/RestaurantCards";
import ReservaPanel from "../components/ReservaPanel";
import MisReservas from "../components/MisReservas";
import RecepcionDashboard from "../components/RecepcionDashboard";
import CreateRecepcionista from "../components/CreateRecepcionista";
import CreateGerente from "../components/CreateGerente";
import CreateRestaurante from "../components/CreateRestaurante";
import CreateMesa from "../components/CreateMesa";

export default function Home() {
  const { user, logout } = useAuth();
  // views: 'list' | 'mine' | 'recep' | 'crearecep' | 'creargerente' | 'crearrest' | 'crearmesa'
  const [view, setView] = useState("list");
  const [selected, setSelected] = useState(null);

  const canRecep = ["RECEPCIONISTA", "GERENTE", "ADMIN"].includes(user?.role);
  const canManage = ["GERENTE", "ADMIN"].includes(user?.role);
  const isAdmin = user?.role === "ADMIN";
  const canCreateMesa = ["GERENTE", "ADMIN"].includes(user?.role);
  const isScoped = ["GERENTE", "RECEPCIONISTA"].includes(user?.role);

  const goList = () => { setView("list"); setSelected(null); };

  return (
    <div style={{ padding: 20, fontFamily: "sans-serif" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <h2 style={{ margin: 0 }}>
          Reservas — Hola <b>{user?.username}</b> (<i>{user?.role}</i>)
        </h2>
        <div>
          <button onClick={goList} disabled={view === "list"}>Restaurantes</button>
          <button onClick={() => { setView("mine"); setSelected(null); }} disabled={view === "mine"} style={{ marginLeft: 8 }}>
            Mis reservas
          </button>
          {canRecep && (
            <button onClick={() => { setView("recep"); setSelected(null); }} disabled={view === "recep"} style={{ marginLeft: 8 }}>
              Recepción
            </button>
          )}
          {canManage && (
            <button onClick={() => { setView("crearecep"); setSelected(null); }} disabled={view === "crearecep"} style={{ marginLeft: 8 }}>
              Crear recepcionista
            </button>
          )}
          {isAdmin && (
            <>
              <button onClick={() => { setView("creargerente"); setSelected(null); }} disabled={view === "creargerente"} style={{ marginLeft: 8 }}>
                Crear gerente (ADMIN)
              </button>
              <button onClick={() => { setView("crearrest"); setSelected(null); }} disabled={view === "crearrest"} style={{ marginLeft: 8 }}>
                Crear restaurante (ADMIN)
              </button>
            </>
          )}
          {canCreateMesa && (
            <button onClick={() => { setView("crearmesa"); setSelected(null); }} disabled={view === "crearmesa"} style={{ marginLeft: 8 }}>
              Crear mesa
            </button>
          )}
          <button onClick={logout} style={{ marginLeft: 12 }}>Cerrar sesión</button>
        </div>
      </header>

      <hr style={{ margin: "16px 0" }} />

      {view === "list" && (
  !selected ? (
    <>
      {isScoped && typeof user?.restaurante_id === "undefined" ? (
        <p style={{ padding: 20 }}>Cargando tu restaurante…</p>
      ) : (
        <>
          <p>Elige un restaurante:</p>
          <RestaurantCards
            onSelect={setSelected}
            onlyMine={isScoped}
            mineId={user?.restaurante_id}
          />
        </>
      )}
    </>
  ) : (
    <ReservaPanel restaurante={selected} onBack={() => setSelected(null)} />
  )
)}

      {view === "mine" && <MisReservas />}

      {view === "recep" && <RecepcionDashboard />}

      {view === "crearecep" && <CreateRecepcionista />}

      {view === "creargerente" && <CreateGerente />}

      {view === "crearrest" && <CreateRestaurante />}

      {view === "crearmesa" && <CreateMesa />}
    </div>
  );
}