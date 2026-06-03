import { useState } from 'react';

export default function Rapports() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleExportPDF = async () => {
    if (!startDate || !endDate) {
      alert('Veuillez sélectionner les dates');
      return;
    }
    setLoading(true);
    setMessage('Génération du rapport PDF...');
    try {
      await window.database.generateReportPDF(startDate, endDate);
      setMessage('Rapport PDF généré.');
    } catch (err) {
      console.error(err);
      alert('Erreur lors de la génération du PDF');
    } finally {
      setLoading(false);
    }
  };

  const handleExportExcel = async () => {
    if (!startDate || !endDate) {
      alert('Veuillez sélectionner les dates');
      return;
    }
    setLoading(true);
    setMessage('Génération du rapport Excel...');
    try {
      await window.database.generateReportExcel(startDate, endDate);
      setMessage('Rapport Excel généré.');
    } catch (err) {
      console.error(err);
      alert('Erreur lors de la génération du fichier Excel');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 style={{ marginBottom: '32px' }}>📄 Rapports de stock</h1>

      <section className="card" style={{ maxWidth: '600px' }}>
        <h2 style={{ fontSize: '1.25rem', marginBottom: '24px' }}>Générer un rapport par période</h2>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '32px' }}>
          <div>
            <label>Date de début</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div>
            <label>Date de fin</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '16px' }}>
          <button
            onClick={handleExportPDF}
            disabled={loading}
            style={{
              flex: 1,
              padding: '12px',
              backgroundColor: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px'
            }}
          >
            <span>📄</span> Exporter en PDF
          </button>
          <button
            onClick={handleExportExcel}
            disabled={loading}
            style={{
              flex: 1,
              padding: '12px',
              backgroundColor: '#10b981', // Success green for Excel
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px'
            }}
          >
            <span>📊</span> Exporter en Excel
          </button>
        </div>

        {message && (
          <div style={{
            marginTop: '24px',
            padding: '12px',
            borderRadius: '6px',
            backgroundColor: 'var(--background)',
            border: '1px solid var(--border)',
            color: 'var(--text-secondary)',
            fontSize: '0.875rem',
            textAlign: 'center'
          }}>
            {loading && <span style={{ display: 'inline-block', marginRight: '8px' }}>⏳</span>}
            {message}
          </div>
        )}
      </section>

      <div style={{ marginTop: '40px', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
        <p>💡 <strong>Note :</strong> Les rapports incluent l'ensemble des mouvements de stock (entrées et sorties) sur la période sélectionnée.</p>
      </div>
    </div>
  );
}
