import React, { useEffect, useState } from 'react';
import { useApi } from '../../../hooks/useApi';
import { PrestamoLibro } from '../../../types';
import toast from 'react-hot-toast';
import Card from '../../ui/Card';
import StatusBadge from '../../ui/StatusBadge';
import ActionButton from '../../ui/ActionButton';
import Pagination from '../../ui/Pagination';
import { PlusIcon, FunnelIcon } from '@heroicons/react/24/outline';
import PrestamoLibroForm from './PrestamoLibroForm';

const ITEMS_PER_PAGE = 10;

const PrestamosLibrosList: React.FC = () => {
  const [prestamos, setPrestamos] = useState<PrestamoLibro[]>([]);
  const [filtered, setFiltered] = useState<PrestamoLibro[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editData, setEditData] = useState<PrestamoLibro | null>(null);
  const [filterEstado, setFilterEstado] = useState<string>('todos');
  const [currentPage, setCurrentPage] = useState(1);
  const { get, delete: deleteRequest } = useApi();

  useEffect(() => {
    fetchPrestamos();
  }, []);

  const fetchPrestamos = async () => {
    setLoading(true);
    try {
      const data = await get<PrestamoLibro[]>('/prestamos-libros');
      setPrestamos(data);
      aplicarFiltros(data, filterEstado);
    } catch (error) {
      toast.error('Error al cargar préstamos');
    } finally {
      setLoading(false);
    }
  };

  const aplicarFiltros = (data: PrestamoLibro[], estado: string) => {
    if (estado === 'todos') {
      setFiltered(data);
    } else {
      setFiltered(data.filter(p => p.estado === estado));
    }
    setCurrentPage(1);
  };

  const handleFilterChange = (estado: string) => {
    setFilterEstado(estado);
    aplicarFiltros(prestamos, estado);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('¿Eliminar este préstamo?')) return;
    try {
      await deleteRequest(`/prestamos-libros/${id}`);
      toast.success('Préstamo eliminado');
      fetchPrestamos();
    } catch (error) {
      toast.error('Error al eliminar');
    }
  };

  const handleEdit = (prestamo: PrestamoLibro) => {
    setEditData(prestamo);
    setShowForm(true);
  };

  const handleFormSuccess = () => {
    setShowForm(false);
    setEditData(null);
    fetchPrestamos();
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  if (loading) return <div className="text-center py-10">Cargando préstamos...</div>;

  const estados = ['todos', 'prestado', 'devuelto', 'vencido', 'extraviado'];
  const counts = prestamos.reduce((acc, p) => {
    acc[p.estado] = (acc[p.estado] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedData = filtered.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  return (
    <div className="space-y-6">
      <Card
        title="Préstamos de Libros"
        subtitle={`${filtered.length} préstamos`}
        actions={
          <button
            onClick={() => {
              setEditData(null);
              setShowForm(true);
            }}
            className="flex items-center gap-1 bg-[#F5A51D] hover:bg-[#E09414] text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <PlusIcon className="h-4 w-4" />
            Nuevo Préstamo
          </button>
        }
      >
        {/* Filtros */}
        <div className="flex flex-wrap gap-2 mb-4">
          <span className="text-xs font-medium text-gray-500 flex items-center gap-1 mr-2">
            <FunnelIcon className="h-3 w-3" />
            Filtrar:
          </span>
          {estados.map((est) => (
            <button
              key={est}
              onClick={() => handleFilterChange(est)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                filterEstado === est
                  ? 'bg-[#18668F] text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {est === 'todos' ? 'Todos' : est}
              {counts[est] !== undefined && (
                <span className="ml-1 opacity-60">({counts[est]})</span>
              )}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase">Usuario</th>
                <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase">Identificación</th>
                <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase">Libro</th>
                <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase">Estado</th>
                <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase">Devolución</th>
                <th className="text-right py-3 px-3 text-xs font-medium text-gray-500 uppercase">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {paginatedData.map((p) => (
                <tr key={p.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                  <td className="py-3 px-3 text-sm font-medium text-gray-800">{p.nombre_completo}</td>
                  <td className="py-3 px-3 text-sm text-gray-600">{p.identificacion}</td>
                  <td className="py-3 px-3 text-sm text-gray-600">
                    {p.libro_titulo || `ID: ${p.libro_id}`}
                  </td>
                  <td className="py-3 px-3 text-sm">
                    <StatusBadge status={p.estado} />
                  </td>
                  <td className="py-3 px-3 text-sm text-gray-600">{p.fecha_devolucion_esperada}</td>
                  <td className="py-3 px-3 text-right space-x-1">
                    <ActionButton type="edit" onClick={() => handleEdit(p)} />
                    <ActionButton type="delete" onClick={() => handleDelete(p.id)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="text-center py-8 text-gray-500">No hay préstamos con este filtro</div>
          )}
        </div>

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          className="mt-4"
        />
      </Card>

      {showForm && (
        <PrestamoLibroForm
          onClose={() => {
            setShowForm(false);
            setEditData(null);
          }}
          onSuccess={handleFormSuccess}
          editData={editData}
        />
      )}
    </div>
  );
};

export default PrestamosLibrosList;