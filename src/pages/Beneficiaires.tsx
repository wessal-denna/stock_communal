import { useState, useEffect } from 'react';

interface Beneficiary {
  id?: number;
  nom: string;
  prenom: string;
  service: string;
}

export default function Beneficiaires() {
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [nom, setNom] = useState('');
  const [prenom, setPrenom] = useState('');
  const [service, setService] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadBeneficiaries();
  }, []);

  const loadBeneficiaries = async () => {
    try {
      const data = await window.database.getBeneficiaries();
      setBeneficiaries(data);
    } catch (err) {
      console.error('Failed to load beneficiaries:', err);
      setError('Erreur lors du chargement des bénéficiaires');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await window.database.createBeneficiary({
        nom,
        prenom,
        service,
      });

      setNom('');
      setPrenom('');
      setService('');
      loadBeneficiaries();
    } catch (err) {
      console.error('Failed to create beneficiary:', err);
      setError('Erreur lors de la création du bénéficiaire');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Voulez-vous vraiment supprimer ce bénéficiaire ? Toutes ses sorties de stock associées seront également supprimées.')) return;

    try {
      await window.database.deleteBeneficiary(id);
      loadBeneficiaries();
    } catch (err) {
      console.error('Failed to delete beneficiary:', err);
      alert('Erreur lors de la suppression');
    }
  };

  return (
    <div>
      <h1 style={{ marginBottom: '32px' }}>👥 Bénéficiaires</h1>

      <div style={{ display: 'grid', gridTemplateColumns: '350px 1fr', gap: '32px', alignItems: 'start' }}>

        {/* ===== FORMULAIRE ===== */}
        <section className="card">
          <h2 style={{ fontSize: '1.25rem', marginBottom: '24px' }}>Nouveau bénéficiaire</h2>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label>Nom</label>
              <input
                type="text"
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                required
                placeholder="Ex: DUPONT"
              />
            </div>
            <div>
              <label>Prénom</label>
              <input
                type="text"
                value={prenom}
                onChange={(e) => setPrenom(e.target.value)}
                required
                placeholder="Ex: Jean"
              />
            </div>
            <div>
              <label>Service / Direction</label>
              <input
                type="text"
                value={service}
                onChange={(e) => setService(e.target.value)}
                required
                placeholder="Ex: Services Techniques"
              />
            </div>
            {error && (
              <p style={{ color: 'var(--danger)', fontSize: '0.875rem', margin: 0, padding: '8px', backgroundColor: 'var(--danger-light)', borderRadius: '4px' }}>
                {error}
              </p>
            )}
            <button type="submit" style={{ marginTop: '8px' }}>
              + Enregistrer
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
            <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Annuaire des bénéficiaires</h2>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
              {beneficiaries.length} personne(s) répertoriée(s)
            </span>
          </div>

          <table>
            <thead>
              <tr>
                <th>Nom & Prénom</th>
                <th>Service</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {beneficiaries.length > 0 ? (
                beneficiaries.map((b) => (
                  <tr key={b.id}>
                    <td style={{ fontWeight: '600' }}>
                      <span style={{ color: 'var(--text-primary)' }}>{b.nom.toUpperCase()}</span> {b.prenom}
                    </td>
                    <td>
                      <span style={{
                        padding: '2px 8px',
                        backgroundColor: '#f1f5f9',
                        color: 'var(--text-secondary)',
                        borderRadius: '4px',
                        fontSize: '0.8125rem',
                        fontWeight: '500',
                        border: '1px solid var(--border)'
                      }}>
                        {b.service}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        onClick={() => handleDelete(b.id!)}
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
                  <td colSpan={3} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>
                    Aucun bénéficiaire enregistré.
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
