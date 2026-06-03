import { useState, useEffect } from 'react';

interface Classification {
  id?: number;
  name: string;
}

export default function Classifications() {
  const [classifications, setClassifications] = useState<Classification[]>([]);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadClassifications();
  }, []);

  const loadClassifications = async () => {
    try {
      const data = await window.database.getClassifications();
      setClassifications(data);
    } catch (err) {
      console.error('Failed to load classifications:', err);
      setError('Erreur lors du chargement des classifications');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('Le nom est requis');
      return;
    }

    try {
      await window.database.createClassification({ name });
      setName('');
      loadClassifications();
    } catch (err) {
      console.error('Failed to create classification:', err);
      setError('Erreur lors de la création de la classification');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Voulez-vous vraiment supprimer cette catégorie ?')) return;

    try {
      await window.database.deleteClassification(id);
      loadClassifications();
    } catch (err: any) {
      console.error('Failed to delete classification:', err);
      if (err.message?.includes('FOREIGN KEY')) {
        alert('Impossible de supprimer : cette catégorie contient des produits.');
      } else {
        alert('Erreur lors de la suppression');
      }
    }
  };

  return (
    <div>
      <h1 style={{ marginBottom: '32px' }}>📁 Classifications</h1>

      <div style={{ display: 'grid', gridTemplateColumns: '350px 1fr', gap: '32px', alignItems: 'start' }}>

        {/* ===== FORMULAIRE ===== */}
        <section className="card">
          <h2 style={{ fontSize: '1.25rem', marginBottom: '24px' }}>Nouvelle catégorie</h2>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label>Nom de la classification</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="Ex: Fournitures de bureau"
              />
            </div>
            {error && (
              <p style={{ color: 'var(--danger)', fontSize: '0.875rem', margin: 0, padding: '8px', backgroundColor: 'var(--danger-light)', borderRadius: '4px' }}>
                {error}
              </p>
            )}
            <button type="submit" style={{ marginTop: '8px' }}>
              + Créer la catégorie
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
            <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Catégories existantes</h2>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
              {classifications.length} classification(s)
            </span>
          </div>

          <table>
            <thead>
              <tr>
                <th>Nom de la catégorie</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {classifications.length > 0 ? (
                classifications.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: '500' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span style={{ color: 'var(--secondary)' }}>📁</span>
                        {c.name}
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        onClick={() => handleDelete(c.id!)}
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
                  <td colSpan={2} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>
                    Aucune classification enregistrée.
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