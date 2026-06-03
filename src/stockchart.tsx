import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  ResponsiveContainer
} from "recharts";

interface ChartData {
  date: string;
  entrees: number;
  sorties: number;
}

export default function StockChart() {
  const [data, setData] = useState<ChartData[]>([]);
  const currentYear = new Date().getFullYear();

  useEffect(() => {
    loadChartData();
  }, []);

  const loadChartData = async () => {
    try {
      const [entries, exits] = await Promise.all([
        window.database.getEntries(),
        window.database.getExits()
      ]);

      const map: Record<string, ChartData> = {};

      for (let i = 0; i < 12; i++) {
        const month = String(i + 1).padStart(2, "0");
        const key = `${currentYear}-${month}`;

        map[key] = {
          date: key,
          entrees: 0,
          sorties: 0,
        };
      }

      entries.forEach((e) => {
        const d = new Date(e.date_entree);
        const key = `${d.getFullYear()}-${String(
          d.getMonth() + 1
        ).padStart(2, "0")}`;

        if (!map[key]) return;

        const total = e.items.reduce(
          (sum: number, item: any) => sum + item.quantity,
          0
        );

        map[key].entrees += total;
      });

      exits.forEach((s) => {
        const d = new Date(s.date_sortie);
        const key = `${d.getFullYear()}-${String(
          d.getMonth() + 1
        ).padStart(2, "0")}`;

        if (!map[key]) return;

        const total = s.items.reduce(
          (sum: number, item: any) => sum + item.quantity,
          0
        );

        map[key].sorties += total;
      });

      const result = Object.values(map).sort(
        (a, b) =>
          new Date(a.date).getTime() - new Date(b.date).getTime()
      );

      setData(result);
    } catch (err) {
      console.error("Erreur graphique:", err);
    }
  };

  return (
    <div style={{ width: '100%', height: 350, marginTop: "10px" }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barGap={8} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />

          <XAxis
            dataKey="date"
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#6b7280', fontSize: 12 }}
            dy={10}
            tickFormatter={(value) => {
              const [, month] = value.split("-");
              const months = [
                "Jan", "Fév", "Mar", "Avr", "Mai", "Juin",
                "Juil", "Août", "Sep", "Oct", "Nov", "Déc"
              ];
              return months[parseInt(month) - 1];
            }}
          />

          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#6b7280', fontSize: 12 }}
          />

          <Tooltip
            cursor={{ fill: '#f3f4f6' }}
            contentStyle={{
              borderRadius: '8px',
              border: '1px solid #e5e7eb',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
            }}
          />

          <Legend
            verticalAlign="top"
            align="right"
            iconType="circle"
            wrapperStyle={{ paddingBottom: '20px', fontSize: '12px', fontWeight: 500 }}
          />

          <Bar
            dataKey="entrees"
            name="Entrées"
            fill="#10b981"
            radius={[4, 4, 0, 0]}
            barSize={20}
          />
          <Bar
            dataKey="sorties"
            name="Sorties"
            fill="#ef4444"
            radius={[4, 4, 0, 0]}
            barSize={20}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}