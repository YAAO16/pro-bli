import React, { useEffect, useState } from 'react';
import { useApi } from '../hooks/useApi';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import toast from 'react-hot-toast';
import Card from '../components/ui/Card';
import {
  UsersIcon,
  BookOpenIcon,
  ComputerDesktopIcon,
  ClipboardDocumentListIcon,
  ArrowTrendingUpIcon,
} from '@heroicons/react/24/outline';

interface Metrics {
  total_usuarios: number;
  total_libros: number;
  total_activos: number;
  prestamos_activos: number;
  prestamos_vencidos: number;
  prestamos_por_mes: {
    meses: string[];
    datos: number[];
  };
}

const AdminDashboard: React.FC = () => {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [loading, setLoading] = useState(true);
  const { get } = useApi();

  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = async () => {
    try {
      const data = await get<Metrics>('/dashboard/metrics');
      setMetrics(data);
    } catch (error) {
      toast.error('Error al cargar métricas');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center min-h-[60vh]">Cargando estadísticas...</div>;
  if (!metrics) return <div className="text-center py-10">No hay datos disponibles</div>;

  const barData = metrics.prestamos_por_mes.meses.map((mes, index) => ({
    mes,
    préstamos: metrics.prestamos_por_mes.datos[index],
  }));

  const pieData = [
    { name: 'Activos', value: metrics.prestamos_activos },
    { name: 'Vencidos', value: metrics.prestamos_vencidos },
  ];
  const COLORS = ['#18668F', '#F5A51D'];

  const totalPrestamos = metrics.prestamos_activos + metrics.prestamos_vencidos;

  const cards = [
    { title: 'Usuarios', value: metrics.total_usuarios, icon: UsersIcon, color: 'text-[#18668F]' },
    { title: 'Libros', value: metrics.total_libros, icon: BookOpenIcon, color: 'text-[#18668F]' },
    { title: 'Activos Fijos', value: metrics.total_activos, icon: ComputerDesktopIcon, color: 'text-[#18668F]' },
    { title: 'Préstamos Activos', value: metrics.prestamos_activos, icon: ClipboardDocumentListIcon, color: 'text-[#F5A51D]' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-heading text-[#18668F]">Panel de Administración</h1>
          <p className="text-sm text-gray-500 mt-1">Visión general del sistema</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <ArrowTrendingUpIcon className="h-4 w-4" />
          <span>{totalPrestamos} préstamos totales</span>
        </div>
      </div>

      {/* Tarjetas de métricas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card) => (
          <Card key={card.title} className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{card.title}</p>
                <p className="text-3xl font-bold text-gray-800 mt-1">{card.value}</p>
              </div>
              <div className={`p-3 rounded-full bg-gray-50 ${card.color}`}>
                <card.icon className="h-6 w-6" />
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Préstamos por Mes">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={barData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="mes" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="préstamos" fill="#18668F" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Distribución de Préstamos">
          <div className="flex flex-col items-center">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  labelLine={true}
                  outerRadius={80}
                  dataKey="value"
                  label={({ name, percent = 0 }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {pieData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex gap-6 mt-2">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-[#18668F]" />
                <span className="text-sm text-gray-600">Activos ({pieData[0].value})</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-[#F5A51D]" />
                <span className="text-sm text-gray-600">Vencidos ({pieData[1].value})</span>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;