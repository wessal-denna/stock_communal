import { useState, useEffect } from "react";

interface StockItem {
  id: number;
  name: string;
  classification_name: string;
  quantity: number;
}

export default function Stock() {
  const [stock, setStock] = useState<StockItem[]>([]);
  const [classifications, setClassifications] = useState<
    { id: number; name: string }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [productFilter, setProductFilter] = useState("");
  const [selectedClassification, setSelectedClassification] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [stockData, classData] = await Promise.all([
        window.database.getStock(),
        window.database.getClassifications(),
      ]);
      setStock(stockData);
      setClassifications(classData as any);
    } catch (err) {
      console.error("Failed to load stock:", err);
      setError("Erreur lors du calcul du stock");
    } finally {
      setLoading(false);
    }
  };

  const getStatus = (quantity: number) => {
    if (quantity <= 0) return { label: "Hors stock", color: "var(--danger)", lightColor: "var(--danger-light)", textColor: "#991b1b" };
    if (quantity < 5) return { label: "Stock faible", color: "var(--warning)", lightColor: "var(--warning-light)", textColor: "#92400e" };
    return { label: "En stock", color: "var(--success)", lightColor: "var(--success-light)", textColor: "#065f46" };
  };

  const filteredStock = stock.filter((item) => {
    const matchProduct = productFilter
      ? item.name.toLowerCase().includes(productFilter.toLowerCase())
      : true;

    const matchClassification = selectedClassification
      ? item.classification_name === selectedClassification
      : true;

    return matchProduct && matchClassification;
  });

  const handleGeneratePDF = async () => {
    try {
      await window.database.generateStockPDF(filteredStock);
    } catch (err) {
      console.error("Erreur PDF:", err);
      alert("Erreur lors de la génération du PDF");
    }
  };

  if (loading) return <div style={{ padding: '20px', color: 'var(--text-secondary)' }}>Chargement du stock...</div>;

  return (
    <div>
      <h1 style={{ marginBottom: '32px' }}>📉 État du stock</h1>

      {error && (
        <p style={{
          color: "var(--danger)",
          backgroundColor: "var(--danger-light)",
          padding: '12px',
          borderRadius: '8px',
          marginBottom: '20px'
        }}>
          {error}
        </p>
      )}

      <div
        style={{
          display: "flex",
          gap: "20px",
          marginBottom: "24px",
          padding: "20px",
          backgroundColor: "white",
          borderRadius: "8px",
          border: "1px solid var(--border)",
          boxShadow: "0 1px 2px rgba(0,0,0,0.05)"
        }}
      >
        <div style={{ flex: 1 }}>
          <label style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '8px', display: 'block' }}>
            Rechercher un produit
          </label>
          <input
            list="products-list"
            value={productFilter}
            onChange={(e) => setProductFilter(e.target.value)}
            placeholder="Saisir un nom..."
            style={{ padding: '8px 12px' }}
          />
          <datalist id="products-list">
            {stock.map((item) => (
              <option key={item.id} value={item.name} />
            ))}
          </datalist>
        </div>

        <div style={{ flex: 1 }}>
          <label style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '8px', display: 'block' }}>
            Filtrer par catégorie
          </label>
          <select
            value={selectedClassification}
            onChange={(e) => setSelectedClassification(e.target.value)}
            style={{ padding: '8px 12px' }}
          >
            <option value="">Toutes les catégories</option>
            {classifications.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Produit</th>
            <th>Classification</th>
            <th>Quantité</th>
            <th style={{ textAlign: 'center' }}>État</th>
          </tr>
        </thead>
        <tbody>
          {filteredStock.length > 0 ? (
            filteredStock.map((item) => {
              const status = getStatus(item.quantity);
              return (
                <tr key={item.id}>
                  <td style={{ fontWeight: '500' }}>{item.name}</td>
                  <td>
                     <span style={{
                        padding: '2px 8px',
                        backgroundColor: '#eff6ff',
                        color: '#1e40af',
                        borderRadius: '4px',
                        fontSize: '0.8125rem',
                        fontWeight: '500'
                      }}>
                        {item.classification_name}
                      </span>
                  </td>
                  <td style={{ fontWeight: '600' }}>{item.quantity}</td>
                  <td style={{ textAlign: 'center' }}>
                    <span
                      style={{
                        backgroundColor: status.lightColor,
                        color: status.textColor,
                        padding: "4px 12px",
                        borderRadius: "20px",
                        fontSize: "0.75rem",
                        fontWeight: "700",
                        textTransform: "uppercase",
                        border: `1px solid ${status.color}33`
                      }}
                    >
                      {status.label}
                    </span>
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={4} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>
                Aucun produit trouvé.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <div
        style={{
          marginTop: "24px",
          display: "flex",
          gap: "12px",
          justifyContent: "flex-end"
        }}
      >
        <button
          onClick={loadData}
          style={{
            backgroundColor: 'white',
            color: 'var(--text-primary)',
            border: '1px solid var(--border)'
          }}
        >
          🔄 Actualiser
        </button>

        <button onClick={handleGeneratePDF}>📄 Générer PDF</button>
      </div>
    </div>
  );
}