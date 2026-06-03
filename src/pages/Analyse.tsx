import { useState, useEffect } from 'react';

interface AnalysisData {
  exits: any[];
  beneficiaries: any[];
}

export default function Analyse() {
  const [data, setData] = useState<AnalysisData | null>(null);
  const [beneficiaryFilter, setBeneficiaryFilter] = useState('');
  const [selectedBeneficiaryId, setSelectedBeneficiaryId] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [exits, beneficiaries] = await Promise.all([
        window.database.getExits(),
        window.database.getBeneficiaries(),
      ]);
      setData({ exits, beneficiaries });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) return <div style={{ padding: '20px', color: 'var(--text-secondary)' }}>Chargement de l'analyse...</div>;

  const filteredBeneficiaries = data.beneficiaries.filter(b =>
    beneficiaryFilter
      ? `${b.nom} ${b.prenom}`.toLowerCase().includes(beneficiaryFilter.toLowerCase())
      : true
  );

  const selectedBeneficiary = data.beneficiaries.find(b => b.id === parseInt(selectedBeneficiaryId));
  const beneficiaryExits = data.exits.filter(e => e.beneficiary_id === parseInt(selectedBeneficiaryId));

  const beneficiaryConsumption: Record<string, number> = {};
  beneficiaryExits.forEach(e => {
    e.items.forEach((item: any) => {
      beneficiaryConsumption[item.product_name] = (beneficiaryConsumption[item.product_name] || 0) + item.quantity;
    });
  });

  const beneficiaryRanking = data.beneficiaries.map(b => {
    const exits = data.exits.filter(e => e.beneficiary_id === b.id);
    const totalQty = exits.reduce((sum, e) => sum + e.items.reduce((iSum: number, i: any) => iSum + i.quantity, 0), 0);
    return { ...b, totalQty };
  }).sort((a, b) => b.totalQty - a.totalQty);

  const services: Record<string, { totalQty: number, products: Record<string, number> }> = {};
  data.exits.forEach(e => {
    const beneficiary = data.beneficiaries.find(b => b.id === e.beneficiary_id);
    const service = beneficiary?.service || 'Inconnu';
    if (!services[service]) services[service] = { totalQty: 0, products: {} };
    e.items.forEach((item: any) => {
      services[service].totalQty += item.quantity;
      services[service].products[item.product_name] = (services[service].products[item.product_name] || 0) + item.quantity;
    });
  });

  const sortedServices = Object.entries(services).sort((a, b) => b[1].totalQty - a[1].totalQty);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      <h1 style={{ marginBottom: 0 }}>🔍 Analyse des consommations</h1>

      {/* 1. Analyse par bénéficiaire */}
      <section className="card">
        <h2 style={{ fontSize: '1.25rem', marginBottom: '20px' }}>Analyse individuelle</h2>

        <div style={{ maxWidth: '500px', marginBottom: '24px' }}>
          <label>Sélectionner un bénéficiaire</label>
          <input
            list="beneficiaries-list"
            value={beneficiaryFilter}
            onChange={(e) => setBeneficiaryFilter(e.target.value)}
            onBlur={() => {
              const match = data.beneficiaries.find(b => `${b.nom} ${b.prenom}` === beneficiaryFilter);
              if (match) setSelectedBeneficiaryId(match.id?.toString() || '');
            }}
            placeholder="Rechercher un nom..."
          />
          <datalist id="beneficiaries-list">
            {filteredBeneficiaries.map(b => (
              <option key={b.id} value={`${b.nom} ${b.prenom}`} />
            ))}
          </datalist>
        </div>

        {selectedBeneficiary ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px', padding: '24px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid var(--border)' }}>
            <div>
              <h3 style={{ fontSize: '1rem', marginTop: 0, color: 'var(--primary)', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>
                Historique des sorties
              </h3>
              <ul style={{ paddingLeft: '20px', color: 'var(--text-secondary)' }}>
                {beneficiaryExits.length > 0 ? (
                  beneficiaryExits.map(e => (
                    <li key={e.id} style={{ marginBottom: '8px' }}>
                      <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{e.date_sortie}</span>
                      <span style={{ marginLeft: '8px' }}>({e.items.length} produit(s))</span>
                    </li>
                  ))
                ) : (
                  <p>Aucune sortie enregistrée.</p>
                )}
              </ul>
            </div>
            <div>
              <h3 style={{ fontSize: '1rem', marginTop: 0, color: 'var(--primary)', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>
                Consommation cumulée
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {Object.entries(beneficiaryConsumption).map(([name, qty]) => (
                  <div key={name} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                    <span>{name}</span>
                    <strong style={{ color: 'var(--text-primary)' }}>{qty}</strong>
                  </div>
                ))}
                <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '2px solid var(--border)', display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontWeight: '700' }}>Total consommé</span>
                  <strong style={{ color: 'var(--secondary)', fontSize: '1.25rem' }}>
                    {Object.values(beneficiaryConsumption).reduce((a, b) => a + (b as number), 0)}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)', border: '1px dashed var(--border)', borderRadius: '12px' }}>
             Veuillez sélectionner un bénéficiaire pour voir ses statistiques.
          </div>
        )}
      </section>

      {/* 2. Classement des bénéficiaires */}
      <section>
        <h2 style={{ fontSize: '1.25rem', marginBottom: '20px' }}>Classement des bénéficiaires</h2>
        <table>
          <thead>
            <tr>
              <th>Bénéficiaire</th>
              <th>Service</th>
              <th style={{ textAlign: 'right' }}>Quantité totale consommée</th>
            </tr>
          </thead>
          <tbody>
            {beneficiaryRanking.map(b => (
              <tr key={b.id}>
                <td style={{ fontWeight: '600' }}>{b.nom} {b.prenom}</td>
                <td>
                  <span style={{
                    padding: '2px 8px',
                    backgroundColor: '#f1f5f9',
                    color: 'var(--text-secondary)',
                    borderRadius: '4px',
                    fontSize: '0.8125rem',
                    fontWeight: '500'
                  }}>
                    {b.service}
                  </span>
                </td>
                <td style={{ textAlign: 'right', fontWeight: '700', color: 'var(--primary)' }}>{b.totalQty}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* 3. Analyse par service */}
      <section>
        <h2 style={{ fontSize: '1.25rem', marginBottom: '20px' }}>Analyse par service</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))', gap: '20px' }}>
          {sortedServices.map(([name, info]) => (
            <div key={name} className="card" style={{ borderLeft: '4px solid var(--success)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{name}</h3>
                <span style={{ backgroundColor: 'var(--success-light)', color: '#065f46', padding: '4px 12px', borderRadius: '20px', fontWeight: '700', fontSize: '0.875rem' }}>
                  {info.totalQty} total
                </span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {Object.entries(info.products).map(([pName, qty]) => (
                  <span key={pName} style={{
                    backgroundColor: 'white',
                    border: '1px solid var(--border)',
                    padding: '4px 10px',
                    borderRadius: '6px',
                    fontSize: '0.8125rem',
                    color: 'var(--text-secondary)'
                  }}>
                    {pName} : <strong style={{ color: 'var(--text-primary)' }}>{qty}</strong>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}