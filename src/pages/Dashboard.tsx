import { useEffect, useState } from "react";
import StockChart from "../stockchart";

interface Stats {
  totalProduits: number;
  totalEntrees: number;
  totalSorties: number;
  alertes: number;
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats>({
    totalProduits: 0,
    totalEntrees: 0,
    totalSorties: 0,
    alertes: 0,
  });

  const [lowStock, setLowStock] = useState<any[]>([]);

  const LOW_STOCK_LIMIT = 5;

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const [stock, entries, exits] = await Promise.all([
        window.database.getStock(),
        window.database.getEntries(),
        window.database.getExits(),
      ]);

      const totalProduits = stock.length;
      const low = stock.filter((item) => item.quantity < LOW_STOCK_LIMIT);
      setLowStock(low);

      const totalEntrees = entries.reduce(
        (sum, e) =>
          sum +
          e.items.reduce((s, item) => s + item.quantity, 0),
        0
      );

      const totalSorties = exits.reduce(
        (sum, s) =>
          sum +
          s.items.reduce((s2, item) => s2 + item.quantity, 0),
        0
      );

      setStats({
        totalProduits,
        totalEntrees,
        totalSorties,
        alertes: low.length,
      });
    } catch (err) {
      console.error("Dashboard error:", err);
    }
  };

  const cardStyle = {
    padding: "20px",
    borderRadius: "10px",
    backgroundColor: "var(--surface)",
    flex: 1,
    textAlign: "center" as const,
    border: "1px solid var(--border)",
    boxShadow: "0 1px 3px 0 rgba(0, 0, 0, 0.1)",
  };

  return (
    <div>
      <h1>📊 Dashboard</h1>

      {/* 📊 CARDS */}
      <div style={{ display: "flex", gap: "15px", marginBottom: "25px" }}>
        <div style={cardStyle}>
          <h3 style={{ color: "var(--text-secondary)", fontSize: "0.875rem", textTransform: "uppercase", marginBottom: "10px" }}>Produits</h3>
          <p style={{ color: "var(--text-primary)", fontSize: "1.5rem", fontWeight: "bold", margin: 0 }}>{stats.totalProduits}</p>
        </div>

        <div style={cardStyle}>
          <h3 style={{ color: "var(--text-secondary)", fontSize: "0.875rem", textTransform: "uppercase", marginBottom: "10px" }}>Entrées</h3>
          <p style={{ color: "var(--text-primary)", fontSize: "1.5rem", fontWeight: "bold", margin: 0 }}>{stats.totalEntrees}</p>
        </div>

        <div style={cardStyle}>
          <h3 style={{ color: "var(--text-secondary)", fontSize: "0.875rem", textTransform: "uppercase", marginBottom: "10px" }}>Sorties</h3>
          <p style={{ color: "var(--text-primary)", fontSize: "1.5rem", fontWeight: "bold", margin: 0 }}>{stats.totalSorties}</p>
        </div>

        <div style={cardStyle}>
          <h3 style={{ color: "var(--text-secondary)", fontSize: "0.875rem", textTransform: "uppercase", marginBottom: "10px" }}>Alertes</h3>
          <p style={{ fontSize: "1.5rem", fontWeight: "bold", margin: 0, color: stats.alertes > 0 ? "var(--danger)" : "var(--success)" }}>
            {stats.alertes}
          </p>
        </div>
      </div>

      {/* ⚠️ STOCK FAIBLE */}
      <div style={{ marginBottom: "25px" }}>
        <h2 style={{ fontSize: "1.25rem" }}>
          ⚠️ Produits en stock faible (moins de {LOW_STOCK_LIMIT})
        </h2>

        {lowStock.length === 0 ? (
          <p style={{ color: "var(--success)", fontWeight: "500" }}>Aucun problème 👍</p>
        ) : (
          <ul style={{ paddingLeft: "20px" }}>
            {lowStock.map((item) => (
              <li
                key={item.id}
                style={{
                  color:
                    item.quantity <= 0
                      ? "var(--danger)"
                      : item.quantity < 3
                      ? "var(--warning)"
                      : "#b45309",
                  fontWeight: "bold",
                  marginBottom: "5px"
                }}
              >
                {item.name} → {item.quantity}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 📊 GRAPHIQUE */}
      <StockChart />
    </div>
  );
}