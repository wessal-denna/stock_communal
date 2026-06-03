import { useState, useEffect } from 'react';

export default function Settings() {
  const [communeName, setCommuneName] = useState('');
  const [settingsId, setSettingsId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const settings = await window.database.getSettings();
      if (settings) {
        setCommuneName(settings.commune_name);
        setSettingsId(settings.id!);
      }
    } catch (err) {
      console.error('Failed to load settings:', err);
      setError('Erreur lors du chargement des paramètres');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess(false);
    setError(null);

    if (!settingsId) return;

    try {
      await window.database.updateSettings({
        id: settingsId,
        commune_name: communeName,
      });
      setSuccess(true);
      // Reload page to update header
      window.location.reload();
    } catch (err) {
      console.error('Failed to update settings:', err);
      setError('Erreur lors de la mise à jour des paramètres');
    }
  };

  if (loading) return <div style={{ padding: '20px', color: 'var(--text-secondary)' }}>Chargement des paramètres...</div>;

  return (
    <div>
      <h1 style={{ marginBottom: '32px' }}>⚙️ Paramètres</h1>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '40px' }}>
        <section className="card">
          <h2 style={{ fontSize: '1.25rem', marginBottom: '24px' }}>Gestion de la commune</h2>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <label>Nom de la commune</label>
              <input
                type="text"
                value={communeName}
                onChange={(e) => setCommuneName(e.target.value)}
                required
                placeholder="Ex: Mairie de Ville"
              />
              <p style={{ marginTop: '8px', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                Ce nom apparaîtra dans l'en-tête de l'application et sur les documents générés.
              </p>
            </div>

            {success && (
              <div style={{
                padding: '12px',
                borderRadius: '6px',
                backgroundColor: 'var(--success-light)',
                color: '#065f46',
                fontSize: '0.875rem',
                fontWeight: '500',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <span>✅</span> Paramètres enregistrés avec succès !
              </div>
            )}

            {error && (
              <div style={{
                padding: '12px',
                borderRadius: '6px',
                backgroundColor: 'var(--danger-light)',
                color: '#991b1b',
                fontSize: '0.875rem',
                fontWeight: '500'
              }}>
                {error}
              </div>
            )}

            <button type="submit" style={{ alignSelf: 'flex-start', padding: '10px 24px' }}>
              Enregistrer les modifications
            </button>
          </form>
        </section>

        <section className="card" style={{ backgroundColor: '#f8fafc', borderStyle: 'dashed' }}>
          <h2 style={{ fontSize: '1.25rem', marginBottom: '16px' }}>À propos de CommuneWare</h2>
          <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6' }}>
            Cette application est conçue pour la gestion simplifiée des stocks communaux.
            Elle fonctionne en mode local pour garantir la confidentialité des données administratives.
          </p>
          <div style={{ marginTop: '24px', paddingTop: '24px', borderTop: '1px solid var(--border)' }}>
            <h3 style={{ fontSize: '0.875rem', color: 'var(--text-primary)', marginBottom: '8px', textTransform: 'uppercase' }}>Données & Sauvegarde</h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              Les données sont stockées localement sur cet ordinateur.
              Il est recommandé de faire des copies régulières du fichier de base de données.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
