import { useState, useEffect } from 'react';

interface Product {
  id?: number;
  name: string;
}

interface Beneficiary {
  id?: number;
  nom: string;
  prenom: string;
}

interface ExitItem {
  product_id: number;
  quantity: number;
}

interface ExitWithItems {
  id?: number;
  date_sortie: string;
  beneficiary_name: string;
  items: { product_id: number; quantity: number; product_name?: string }[];
}

export default function Sorties() {
  const [exits, setExits] = useState<ExitWithItems[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [stock, setStock] = useState<any[]>([]);

  const [beneficiaryFilter, setBeneficiaryFilter] = useState('');
  const [selectedBeneficiaryId, setSelectedBeneficiaryId] = useState('');

  const today = new Date().toISOString().split('T')[0];
  const [dateSortie, setDateSortie] = useState(today);

  const [currentItems, setCurrentItems] = useState<ExitItem[]>([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedQuantity, setSelectedQuantity] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [exitsData, productsData, beneficiariesData, stockData] = await Promise.all([
        window.database.getExits(),
        window.database.getProducts(),
        window.database.getBeneficiaries(),
        window.database.getStock(),
      ]);

      setExits(exitsData);
      setProducts(productsData);
      setBeneficiaries(beneficiariesData);
      setStock(stockData);
    } catch (err) {
      console.error('Failed to load data:', err);
      setError('Erreur lors du chargement des données');
    }
  };

  const getAvailableStock = (productId: number) => {
    const item = stock.find((s) => s.id === productId);
    return item ? item.quantity : 0;
  };

  const addItem = () => {
    if (!selectedProductId || !selectedQuantity) return;

    const productId = parseInt(selectedProductId);
    const quantity = parseFloat(selectedQuantity);

    const availableStock = getAvailableStock(productId);

    if (quantity > availableStock) {
      setError(`Stock insuffisant ! Disponible: ${availableStock}`);
      return;
    }

    setError(null);

    setCurrentItems([
      ...currentItems,
      { product_id: productId, quantity },
    ]);

    setSelectedProductId('');
    setSelectedQuantity('');
  };

  const removeItem = (index: number) => {
    setCurrentItems(currentItems.filter((_, i) => i !== index));
  };

  const handleGeneratePDF = async (exit: ExitWithItems) => {
    try {
      await window.database.generateExitPDF(exit);
    } catch (err) {
      console.error('Failed to generate PDF:', err);
      alert('Erreur lors de la génération du PDF');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedBeneficiaryId) {
      setError('Sélectionnez un bénéficiaire');
      return;
    }

    if (currentItems.length === 0) {
      setError('Ajoutez au moins un produit');
      return;
    }

    setError(null);

    try {
      await window.database.createExit(
        { date_sortie: dateSortie, beneficiary_id: parseInt(selectedBeneficiaryId) },
        currentItems
      );

      setSelectedBeneficiaryId('');
      setBeneficiaryFilter('');
      setDateSortie(today);
      setCurrentItems([]);
      loadData();
    } catch (err) {
      console.error('Failed to create exit:', err);
      setError('Erreur lors de la création de la sortie');
    }
  };

  const handleDeleteExit = async (id: number) => {
    if (!window.confirm('Voulez-vous vraiment supprimer cet historique de sortie ?')) return;

    try {
      await window.database.deleteExit(id);
      loadData();
    } catch (err) {
      console.error('Failed to delete exit:', err);
      alert('Erreur lors de la suppression');
    }
  };

  const getProductName = (id: number) => {
    return products.find((p) => p.id === id)?.name || 'Inconnu';
  };

  const filteredBeneficiaries = beneficiaries.filter(b =>
    beneficiaryFilter
      ? `${b.nom} ${b.prenom}`.toLowerCase().includes(beneficiaryFilter.toLowerCase())
      : true
  );

  return (
    <div>
      <h1 style={{ marginBottom: '32px' }}>📤 Sorties de stock</h1>

      <section className="card" style={{ marginBottom: '40px' }}>
        <h2 style={{ fontSize: '1.25rem', marginBottom: '24px' }}>Nouvelle sortie</h2>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            {/* Bénéficiaire */}
            <div>
              <label>Bénéficiaire</label>
              <input
                list="beneficiaries-list"
                value={beneficiaryFilter}
                onChange={(e) => setBeneficiaryFilter(e.target.value)}
                onBlur={() => {
                  const match = beneficiaries.find(b => `${b.nom} ${b.prenom}` === beneficiaryFilter);
                  if (match) setSelectedBeneficiaryId(match.id?.toString() || '');
                }}
                placeholder="Rechercher un bénéficiaire..."
                required
              />
              <datalist id="beneficiaries-list">
                {filteredBeneficiaries.map(b => (
                  <option key={b.id} value={`${b.nom} ${b.prenom}`} />
                ))}
              </datalist>
            </div>

            {/* Date */}
            <div>
              <label>Date de sortie</label>
              <input
                type="date"
                value={dateSortie}
                onChange={(e) => setDateSortie(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Produits */}
          <div style={{ padding: '20px', backgroundColor: '#f8fafc', border: '1px dashed var(--border)', borderRadius: '8px' }}>
            <h3 style={{ fontSize: '1rem', marginTop: 0, marginBottom: '16px', color: 'var(--text-primary)' }}>Produits à sortir</h3>

            <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
              <div style={{ flex: 2 }}>
                <select
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                >
                  <option value="">Sélectionner un produit...</option>
                  {products.map(p => {
                    const stockQty = getAvailableStock(p.id!);
                    return (
                      <option key={p.id} value={p.id} disabled={stockQty <= 0}>
                        {p.name} (Disponible: {stockQty})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div style={{ flex: 1 }}>
                <input
                  type="number"
                  min="1"
                  placeholder="Qté"
                  value={selectedQuantity}
                  onChange={(e) => setSelectedQuantity(e.target.value)}
                />
              </div>

              <button type="button" onClick={addItem} style={{ backgroundColor: 'var(--secondary)', color: 'white' }}>
                Ajouter
              </button>
            </div>

            {currentItems.length > 0 ? (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {currentItems.map((item, index) => (
                  <li key={index} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 12px',
                    backgroundColor: 'white',
                    border: '1px solid var(--border)',
                    borderRadius: '6px',
                    marginBottom: '8px'
                  }}>
                    <span>
                      <strong style={{ color: 'var(--primary)' }}>{getProductName(item.product_id)}</strong>
                      <span style={{ color: 'var(--text-secondary)', marginLeft: '8px' }}>× {item.quantity}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      style={{
                        padding: '4px 8px',
                        backgroundColor: 'var(--danger-light)',
                        color: 'var(--danger)',
                        fontSize: '0.75rem'
                      }}
                    >
                      Supprimer
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem', textAlign: 'center', padding: '12px' }}>
                Aucun produit sélectionné
              </p>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button type="submit" style={{ padding: '12px 24px' }}>
              ✅ Enregistrer la sortie
            </button>
            {error && <p style={{ color: 'var(--danger)', margin: 0, fontWeight: '500' }}>{error}</p>}
          </div>
        </form>
      </section>

      {/* Historique */}
      <section>
        <h2 style={{ fontSize: '1.25rem', marginBottom: '20px' }}>Historique des sorties</h2>

        <table>
          <thead>
            <tr>
              <th style={{ width: '150px' }}>Date</th>
              <th style={{ width: '200px' }}>Bénéficiaire</th>
              <th>Produits & Quantités</th>
              <th style={{ textAlign: 'center', width: '120px' }}>Bon</th>
              <th style={{ textAlign: 'right', width: '100px' }}>Actions</th>
            </tr>
          </thead>

          <tbody>
            {exits.length > 0 ? (
              exits.map(e => (
                <tr key={e.id}>
                  <td style={{ fontWeight: '500' }}>{e.date_sortie}</td>
                  <td>{e.beneficiary_name}</td>
                  <td>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {e.items.map((item, i) => (
                        <span key={i} style={{
                          fontSize: '0.8125rem',
                          backgroundColor: '#f8fafc',
                          border: '1px solid var(--border)',
                          padding: '2px 8px',
                          borderRadius: '4px',
                          color: 'var(--text-primary)'
                        }}>
                          {item.product_name} <strong style={{ color: 'var(--primary)' }}>({item.quantity})</strong>
                        </span>
                      ))}
                    </div>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <button
                      onClick={() => handleGeneratePDF(e)}
                      style={{
                        padding: '4px 12px',
                        backgroundColor: 'white',
                        color: 'var(--primary)',
                        border: '1px solid var(--primary)',
                        fontSize: '0.75rem'
                      }}
                    >
                      📄 PDF
                    </button>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      onClick={() => handleDeleteExit(e.id!)}
                      style={{
                        padding: '4px 8px',
                        backgroundColor: 'var(--danger-light)',
                        color: 'var(--danger)',
                        fontSize: '0.75rem'
                      }}
                    >
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>
                  Aucune sortie enregistrée
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}