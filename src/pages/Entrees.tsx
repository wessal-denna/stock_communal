import { useState, useEffect } from 'react';

interface Product {
  id?: number;
  name: string;
}

interface EntryItem {
  product_id: number;
  quantity: number;
}

interface EntryWithItems {
  id?: number;
  bon_commande: string;
  date_commande: string;
  date_entree: string;
  items: { product_id: number; quantity: number; product_name?: string }[];
}

export default function Entrees() {
  const [entries, setEntries] = useState<EntryWithItems[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [bonCommande, setBonCommande] = useState('');
  const [dateCommande, setDateCommande] = useState('');
  
  const today = new Date().toISOString().split('T')[0];
  const [dateEntree, setDateEntree] = useState(today);

  const [currentItems, setCurrentItems] = useState<EntryItem[]>([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedQuantity, setSelectedQuantity] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [entriesData, productsData] = await Promise.all([
        window.database.getEntries(),
        window.database.getProducts(),
      ]);
      setEntries(entriesData);
      setProducts(productsData);
    } catch (err) {
      console.error('Failed to load entries or products:', err);
      setError('Erreur lors du chargement des données');
    }
  };

  const addItem = () => {
    if (!selectedProductId || !selectedQuantity) return;
    setCurrentItems([
      ...currentItems,
      { product_id: parseInt(selectedProductId), quantity: parseFloat(selectedQuantity) },
    ]);
    setSelectedProductId('');
    setSelectedQuantity('');
  };

  const removeItem = (index: number) => {
    setCurrentItems(currentItems.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentItems.length === 0) {
      setError('Ajoutez au moins un produit');
      return;
    }
    setError(null);

    try {
      await window.database.createEntry(
        { bon_commande: bonCommande, date_commande: dateCommande, date_entree: dateEntree },
        currentItems
      );
      setBonCommande('');
      setDateCommande('');
      setDateEntree(today);
      setCurrentItems([]);
      loadData();
    } catch (err) {
      console.error('Failed to create entry:', err);
      setError('Erreur lors de la création de l\'entrée');
    }
  };

  const handleDeleteEntry = async (id: number) => {
    if (!window.confirm('Voulez-vous vraiment supprimer cet historique de réception ?')) return;

    try {
      await window.database.deleteEntry(id);
      loadData();
    } catch (err) {
      console.error('Failed to delete entry:', err);
      alert('Erreur lors de la suppression');
    }
  };

  const getProductName = (id: number) => {
    return products.find((p) => p.id === id)?.name || 'Inconnu';
  };

  return (
    <div>
      <h1 style={{ marginBottom: '32px' }}>📥 Entrées de stock</h1>

      <section className="card" style={{ marginBottom: '40px' }}>
        <h2 style={{ fontSize: '1.25rem', marginBottom: '24px' }}>Nouvelle réception</h2>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '20px' }}>
            <div>
              <label>N° Bon de commande</label>
              <input type="text" value={bonCommande} onChange={(e) => setBonCommande(e.target.value)} required placeholder="Ex: BC-2023-001" />
            </div>
            <div>
              <label>Date de commande</label>
              <input type="date" value={dateCommande} onChange={(e) => setDateCommande(e.target.value)} required />
            </div>
            <div>
              <label>Date de réception</label>
              <input type="date" value={dateEntree} onChange={(e) => setDateEntree(e.target.value)} required />
            </div>
          </div>

          <div style={{ padding: '20px', backgroundColor: '#f8fafc', border: '1px dashed var(--border)', borderRadius: '8px' }}>
            <h3 style={{ fontSize: '1rem', marginTop: 0, marginBottom: '16px', color: 'var(--text-primary)' }}>Produits à ajouter</h3>

            <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
              <div style={{ flex: 2 }}>
                <select value={selectedProductId} onChange={(e) => setSelectedProductId(e.target.value)}>
                  <option value="">Choisir un produit...</option>
                  {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div style={{ flex: 1 }}>
                <input type="number" step="1" min="1" placeholder="Qté" value={selectedQuantity} onChange={(e) => setSelectedQuantity(e.target.value)} />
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
              ✅ Enregistrer l'entrée
            </button>
            {error && <p style={{ color: 'var(--danger)', margin: 0, fontWeight: '500' }}>{error}</p>}
          </div>
        </form>
      </section>

      <section>
        <h2 style={{ fontSize: '1.25rem', marginBottom: '20px' }}>Historique des réceptions</h2>
        <table>
          <thead>
            <tr>
              <th style={{ width: '150px' }}>Date Réception</th>
              <th style={{ width: '200px' }}>Bon de Commande</th>
              <th>Produits & Quantités</th>
              <th style={{ textAlign: 'right', width: '100px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {entries.length > 0 ? (
              entries.map(e => (
                <tr key={e.id}>
                  <td style={{ fontWeight: '500' }}>{e.date_entree}</td>
                  <td>
                    <code style={{ backgroundColor: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', fontSize: '0.875rem' }}>
                      {e.bon_commande}
                    </code>
                  </td>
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
                  <td style={{ textAlign: 'right' }}>
                    <button
                      onClick={() => handleDeleteEntry(e.id!)}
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
                <td colSpan={4} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>
                  Aucune entrée enregistrée
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}