import { useState, useEffect } from "react";
import Classifications from "./pages/Classifications";
import Produits from "./pages/Produits";
import Beneficiaires from "./pages/Beneficiaires";
import Entrees from "./pages/Entrees";
import Sorties from "./pages/Sorties";
import Stock from "./pages/Stock";
import Settings from "./pages/Settings";
import Rapports from "./pages/Rapports";
import Analyse from "./pages/Analyse";
import Dashboard from "./pages/Dashboard";

function App() {
  const [page, setPage] = useState("dashboard");
  const [communeName, setCommuneName] = useState("Chargement...");
  const [sidebarOpen, setSidebarOpen] = useState(true); // ✅ Par défaut ouvert pour plus de confort

  useEffect(() => {
    loadCommuneName();
  }, []);

  const loadCommuneName = async () => {
    try {
      const settings = await window.database.getSettings();
      if (settings) {
        setCommuneName(settings.commune_name);
      }
    } catch (err) {
      console.error(err);
      setCommuneName("Ma Commune");
    }
  };

  const renderPage = () => {
    switch (page) {
      case "dashboard": return <Dashboard />;
      case "classifications": return <Classifications />;
      case "produits": return <Produits />;
      case "stock": return <Stock />;
      case "entrees": return <Entrees />;
      case "sorties": return <Sorties />;
      case "beneficiaires": return <Beneficiaires />;
      case "parametres": return <Settings />;
      case "rapports": return <Rapports />;
      case "analyse": return <Analyse />;
      default: return <Dashboard />;
    }
  };

  const getMenuItemStyle = (currentPage: string) => ({
    padding: "12px 16px",
    cursor: "pointer",
    borderRadius: "6px",
    marginBottom: "4px",
    backgroundColor: page === currentPage ? "#2563eb" : "transparent",
    color: "white",
    fontWeight: page === currentPage ? "600" : "400",
    transition: "background-color 0.2s",
  });

  return (
    <div style={{ display: "flex", height: "100vh", overflow: "hidden", backgroundColor: "var(--background)" }}>

      {/* Sidebar */}
      {sidebarOpen && (
        <div
          style={{
            width: "260px",
            backgroundColor: "#1e3a8a", // ✅ Bleu institutionnel
            color: "white",
            padding: "24px 16px",
            display: "flex",
            flexDirection: "column",
            boxShadow: "2px 0 8px rgba(0,0,0,0.1)",
            zIndex: 10
          }}
        >
          <div style={{ marginBottom: "32px", paddingLeft: "8px" }}>
            <h2 style={{ color: "white", margin: 0, fontSize: "1.5rem", fontWeight: "bold" }}>CommuneWare</h2>
            <p style={{ color: "#bfdbfe", margin: "4px 0 0 0", fontSize: "0.85rem" }}>Gestion de Stock</p>
          </div>

          <nav style={{ flex: 1, overflowY: "auto" }}>
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
              <li style={getMenuItemStyle("dashboard")} onClick={() => setPage("dashboard")}>📊 Dashboard</li>
              <li style={getMenuItemStyle("classifications")} onClick={() => setPage("classifications")}>📁 Classifications</li>
              <li style={getMenuItemStyle("produits")} onClick={() => setPage("produits")}>📦 Produits</li>
              <li style={getMenuItemStyle("stock")} onClick={() => setPage("stock")}>📉 État du Stock</li>
              <li style={getMenuItemStyle("entrees")} onClick={() => setPage("entrees")}>📥 Entrées</li>
              <li style={getMenuItemStyle("sorties")} onClick={() => setPage("sorties")}>📤 Sorties</li>
              <li style={getMenuItemStyle("beneficiaires")} onClick={() => setPage("beneficiaires")}>👥 Bénéficiaires</li>
              <li style={getMenuItemStyle("rapports")} onClick={() => setPage("rapports")}>📄 Rapports</li>
              <li style={getMenuItemStyle("analyse")} onClick={() => setPage("analyse")}>🔍 Analyse</li>
              <li style={getMenuItemStyle("parametres")} onClick={() => setPage("parametres")}>⚙️ Paramètres</li>
            </ul>
          </nav>
        </div>
      )}

      {/* Main */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>

        {/* Header */}
        <header
          style={{
            padding: "16px 24px",
            backgroundColor: "white",
            borderBottom: "1px solid var(--border)",
            display: "flex",
            alignItems: "center",
            gap: "20px",
            boxShadow: "0 1px 2px rgba(0,0,0,0.03)"
          }}
        >
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            style={{
              fontSize: "18px",
              cursor: "pointer",
              padding: "8px 12px",
              backgroundColor: "transparent",
              border: "1px solid var(--border)",
              color: "var(--text-secondary)",
              borderRadius: "6px"
            }}
          >
            ☰
          </button>

          <h1 style={{ margin: 0, fontSize: "1.25rem", color: "var(--text-primary)" }}>
            {communeName}
          </h1>
        </header>

        {/* CONTENT */}
        <div style={{ flex: 1, overflowY: "auto", padding: "32px" }}>
          <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
            {renderPage()}
          </div>
        </div>

      </div>
    </div>
  );
}

export default App;