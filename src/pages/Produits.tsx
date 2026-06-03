import { useState, useEffect } from 'react';
interface Classification {
  id?: number;
  name: string;
}

interface Product {
  id?: number;
  name: string;
  classification_id: number;
  unite?: string | null;
}

export default function Produits() {
  const [products, setProducts] = useState<Product[]>([]);
  const [classifications, setClassifications] = useState<Classification[]>([]);
  const [name, setName] = useState('');
  const [classificationId, setClassificationId] = useState<string>('');
  const [unite, setUnite] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [productFilter, setProductFilter] = useState('');
  const [selectedClassificationId, setSelectedClassificationId] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [productsData, classificationsData] = await Promise.all([
        window.database.getProducts(),
        window.database.getClassifications(),
      ]);

      setProducts(productsData);
      setClassifications(classificationsData);

      if (classificationsData.length > 0 && !classificationId) {
        const firstId = classificationsData[0].id;
        if (firstId !== undefined) {
          setClassificationId(firstId.toString());
        }
      }
    } catch (err) {
      console.error('Failed to load products or classifications:', err);
      setError('Erreur lors du chargement des données');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!classificationId) {
      setError('Veuillez sélectionner une classification');
      return;
    }

    try {
      await window.database.createProduct({
        name,
        classification_id: parseInt(classificationId),
        unite: unite.trim() || null,
      });

      setName('');
      setUnite('');
      loadData();
    } catch (err) {
      console.error('Failed to create product:', err);
      setError('Erreur lors de la création du produit');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Voulez-vous vraiment supprimer ce produit ? Toutes les entrées et sorties associées seront également supprimées.')) return;

    try {
      await window.database.deleteProduct(id);
      loadData();
    } catch (err) {
      console.error('Failed to delete product:', err);
      alert('Erreur lors de la suppression');
    }
  };

  const getClassificationName = (id: number) => {
    const classification = classifications.find((c) => c.id === id);
    return classification ? classification.name : 'Inconnu';
  };

  const filteredProducts = products.filter(p => {
    const matchProduct = productFilter
      ? p.name.toLowerCase().includes(productFilter.toLowerCase())
      : true;

    const matchClassification = selectedClassificationId
      ? p.classification_id === parseInt(selectedClassificationId)
      : true;

    return matchProduct && matchClassification;
  });

  return (
    <div>
      <h1 style={{ marginBottom: '32px' }}>📦 Produits</h1>

      <div style={{ display: 'grid', gridTemplateColumns: '350px 1fr', gap: '32px', alignItems: 'start' }}>

        {/* ===== FORMULAIRE ===== */}
        <section className="card">
          <h2 style={{ fontSize: '1.25rem', marginBottom: '24px' }}>Ajouter un produit</h2>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label>Nom du produit</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Papier A4"
                required
              />
            </div>

            <div>
              <label>Classification</label>
              <select
                value={classificationId}
                onChange={(e) => setClassificationId(e.target.value)}
                required
              >
                <option value="">Sélectionner une catégorie</option>
                {classifications.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label>Unité de mesure</label>
              <input
                type="text"
                value={unite}
                onChange={(e) => setUnite(e.target.value)}
                placeholder="Ex: Ramette, kg, unité..."
              />
            </div>

            {error && (
              <p style={{ color: 'var(--danger)', fontSize: '0.875rem', margin: 0, padding: '8px', backgroundColor: 'var(--danger-light)', borderRadius: '4px' }}>
                {error}
              </p>
            )}

            <button type="submit" style={{ marginTop: '8px' }}>
              + Ajouter le produit
            </button>
          </form>
        </section>

        {/* ===== LISTE ===== */}
        <section>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '20px'
          }}>
            <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Liste des produits</h2>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
              {filteredProducts.length} produit(s) trouvé(s)
            </span>
          </div>

          <div style={{
            display: 'flex',
            gap: '16px',
            marginBottom: '24px',
            padding: '20px',
            backgroundColor: 'white',
            borderRadius: '8px',
            border: '1px solid var(--border)',
            boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
          }}>

            {/* RECHERCHE */}
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>Rechercher un produit</label>
              <input
                list="products-list"
                value={productFilter}
                onChange={(e) => setProductFilter(e.target.value)}
                placeholder="Saisir un nom..."
                style={{ padding: '8px 12px' }}
              />
              <datalist id="products-list">
                {products.map(p => (
                  <option key={p.id} value={p.name} />
                ))}
              </datalist>
            </div>

            {/* FILTRE CLASSIFICATION */}
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>Filtrer par catégorie</label>
              <select
                value={selectedClassificationId}
                onChange={(e) => setSelectedClassificationId(e.target.value)}
                style={{ padding: '8px 12px' }}
              >
                <option value="">Toutes les catégories</option>
                {classifications.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* TABLE */}
          <table>
            <thead>
              <tr>
                <th>Nom</th>
                <th>Classification</th>
                <th>Unité</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredProducts.length > 0 ? (
                filteredProducts.map(p => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: '500' }}>{p.name}</td>
                    <td>
                      <span style={{
                        padding: '2px 8px',
                        backgroundColor: '#eff6ff',
                        color: '#1e40af',
                        borderRadius: '4px',
                        fontSize: '0.8125rem',
                        fontWeight: '500'
                      }}>
                        {getClassificationName(p.classification_id)}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{p.unite || '—'}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        onClick={() => handleDelete(p.id!)}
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
                    Aucun produit ne correspond à votre recherche.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}