import React, { useEffect, useState } from 'react';
import { useApi } from '../hooks/useApi';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  BookOpenIcon,
  ComputerDesktopIcon,
  ClipboardDocumentListIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon,
  EnvelopeIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../context/AuthContext';

interface DashboardStats {
  total_libros: number;
  total_activos: number;
  prestamos_activos: number;
  prestamos_vencidos: number;
  prestamos_hoy: number;
  prestamos_proximos: number;
  prestamos_por_mes: {
    meses: string[];
    datos: number[];
  };
  prestamos_por_estado: {
    estado: string;
    cantidad: number;
  }[];
}

const BibliotecarioDashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const { get, post } = useApi();
  const { user } = useAuth();

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const data = await get<DashboardStats>('/bibliotecario/dashboard');
      setStats(data);
    } catch (error) {
      toast.error('Error al cargar estadísticas');
    } finally {
      setLoading(false);
    }
  };

  const enviarRecordatorios = async () => {
    if (enviando) return;
    setEnviando(true);
    try {
      toast.loading('Enviando recordatorios...', { id: 'reminders' });
      // CORRECCIÓN: post espera 2 argumentos (url, data)
      const response = await post('/email/send-reminders?dias_antes=3', {});
      toast.success(response.message || 'Recordatorios enviados correctamente');
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Error al enviar recordatorios');
    } finally {
      toast.dismiss('reminders');
      setEnviando(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <ArrowPathIcon className="h-8 w-8 text-[#18668F] animate-spin mx-auto" />
          <p className="mt-4 text-gray-500">Cargando dashboard...</p>
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="text-center py-10">
        <p className="text-gray-500">No hay datos disponibles</p>
        <button
          onClick={fetchStats}
          className="mt-4 text-[#18668F] hover:text-[#0D4A6B]"
        >
          Reintentar
        </button>
      </div>
    );
  }

  // No usamos gráficos en esta versión limpia, solo métricas y botón
  const metricsCards = [
    {
      title: 'Libros',
      value: stats.total_libros,
      icon: BookOpenIcon,
      color: 'bg-blue-50 text-[#18668F]',
      link: '/bibliotecario/libros',
    },
    {
      title: 'Activos Fijos',
      value: stats.total_activos,
      icon: ComputerDesktopIcon,
      color: 'bg-purple-50 text-purple-600',
      link: '/bibliotecario/activos',
    },
    {
      title: 'Préstamos Activos',
      value: stats.prestamos_activos,
      icon: ClipboardDocumentListIcon,
      color: 'bg-green-50 text-green-600',
      link: '/bibliotecario/prestamos-libros',
    },
    {
      title: 'Préstamos Vencidos',
      value: stats.prestamos_vencidos,
      icon: ExclamationTriangleIcon,
      color: 'bg-red-50 text-red-600',
      link: '/bibliotecario/prestamos-libros?estado=vencido',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Encabezado con botón de recordatorios */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading text-[#18668F]">
            Bienvenido, {user?.nombre || 'Bibliotecario'}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Panel de control del sistema bibliotecario
          </p>
        </div>
        <button
          onClick={enviarRecordatorios}
          disabled={enviando}
          className="flex items-center gap-2 bg-[#F5A51D] hover:bg-[#E09414] text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
        >
          <EnvelopeIcon className="h-4 w-4" />
          {enviando ? 'Enviando...' : 'Enviar Recordatorios'}
        </button>
      </div>

      {/* Tarjetas de métricas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {metricsCards.map((card) => (
          <Link
            key={card.title}
            to={card.link}
            className="block bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all hover:border-[#F5A51D]"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{card.title}</p>
                <p className="text-3xl font-bold text-gray-800 mt-1">{card.value}</p>
              </div>
              <div className={`p-3 rounded-full ${card.color}`}>
                <card.icon className="h-6 w-6" />
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Indicadores rápidos */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-50 rounded-full">
              <ClipboardDocumentListIcon className="h-6 w-6 text-[#18668F]" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{stats.prestamos_hoy}</p>
              <p className="text-sm text-gray-500">Préstamos realizados hoy</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-yellow-50 rounded-full">
              <ExclamationTriangleIcon className="h-6 w-6 text-yellow-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{stats.prestamos_proximos}</p>
              <p className="text-sm text-gray-500">Vencen en los próximos 3 días</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-50 rounded-full">
              <ClipboardDocumentListIcon className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">
                {stats.prestamos_activos + stats.prestamos_vencidos}
              </p>
              <p className="text-sm text-gray-500">Préstamos totales gestionados</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BibliotecarioDashboard;