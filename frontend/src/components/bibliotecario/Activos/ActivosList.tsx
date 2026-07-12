import React, { useEffect, useState } from 'react';
import { useApi } from '../../../hooks/useApi';
import { ActivoFijo } from '../../../types';
import toast from 'react-hot-toast';
import Card from '../../ui/Card';
import SearchBar from '../../ui/SearchBar';
import StatusBadge from '../../ui/StatusBadge';
import ActionButton from '../../ui/ActionButton';
import Pagination from '../../ui/Pagination';
import { PlusIcon } from '@heroicons/react/24/outline';
import ActivoForm from './ActivoForm';
import ImportModal from '../../ui/ImportModal';

const ActivosList: React.FC = () => {
  const [activos, setActivos] = useState<ActivoFijo[]>([]);
  const [filtered, setFiltered] = useState<ActivoFijo[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingActivo, setEditingActivo] = useState<ActivoFijo | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [showImportModal, setShowImportModal] = useState(false);

  const { get, delete: deleteRequest } = useApi();

  useEffect(() => {
    fetchActivos();
  }, []);

  const fetchActivos = async () => {
    try {
      const data = await get<ActivoFijo[]>('/activos');
      setActivos(data);
      setFiltered(data);
      setCurrentPage(1);
    } catch (error) {
      toast.error('Error al cargar activos');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (query: string) => {
    if (!query.trim()) {
      setFiltered(activos);
      setCurrentPage(1);
      return;
    }
    const q = query.toLowerCase();
    const result = activos.filter(a =>
      a.placa.toLowerCase().includes(q) ||
      a.nombre_activo.toLowerCase().includes(q) ||
      (a.codigo && a.codigo.toLowerCase().includes(q))
    );
    setFiltered(result);
    setCurrentPage(1);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('¿Eliminar este activo? Esta acción no se puede deshacer.')) return;
    try {
      await deleteRequest(`/activos/${id}`);
      toast.success('Activo eliminado');
      fetchActivos();
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Error al eliminar el activo';
      toast.error(message);
    }
  };

  const handleEdit = (activo: ActivoFijo) => {
    setEditingActivo(activo);
    setShowForm(true);
  };

  const handleFormSuccess = () => {
    setShowForm(false);
    setEditingActivo(null);
    fetchActivos();
  };

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, filtered.length);
  const currentItems = filtered.slice(startIndex, endIndex);

  if (loading) return <div className="text-center py-10">Cargando activos...</div>;

  return (
    <div className="space-y-6">
      <Card
          title="Activos Fijos"
          subtitle={`${filtered.length} activos registrados`}
          actions={
            <>
              <button
                onClick={() => setShowImportModal(true)}
                className="flex items-center gap-1 bg-[#18668F] hover:bg-[#0D4A6B] text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
              >
                📤 Importar
              </button>
              <button
                onClick={() => {
                  setEditingActivo(null);
                  setShowForm(true);
                }}
                className="flex items-center gap-1 bg-[#F5A51D] hover:bg-[#E09414] text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
              >
                <PlusIcon className="h-4 w-4" />
                Nuevo Activo
              </button>
            </>
          }
        >
        <div className="mb-4">
          <SearchBar onSearch={handleSearch} placeholder="Buscar por placa, código o nombre..." />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase">Placa</th>
                <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase">Activo</th>
                <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase">Estado</th>
                <th className="text-right py-3 px-3 text-xs font-medium text-gray-500 uppercase">Valor</th>
                <th className="text-right py-3 px-3 text-xs font-medium text-gray-500 uppercase">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {currentItems.map((a) => (
                <tr key={a.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                  <td className="py-3 px-3 text-sm font-mono text-[#18668F]">{a.placa}</td>
                  <td className="py-3 px-3 text-sm">
                    <div className="font-medium text-gray-800">{a.nombre_activo}</div>
                    {a.codigo && <div className="text-xs text-gray-400">{a.codigo}</div>}
                  </td>
                  <td className="py-3 px-3 text-sm">
                    <StatusBadge status={a.estado} />
                  </td>
                  <td className="py-3 px-3 text-right text-sm font-medium text-gray-700">
                    ${a.valor_adquisicion.toLocaleString('es-CO')}
                  </td>
                  <td className="py-3 px-3 text-right space-x-1">
                    <ActionButton type="edit" onClick={() => handleEdit(a)} />
                    <ActionButton type="delete" onClick={() => handleDelete(a.id)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="text-center py-8 text-gray-500">No se encontraron activos</div>
          )}
        </div>

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          className="mt-4"
        />
      </Card>

      {showForm && (
        <ActivoForm
          activo={editingActivo}
          onClose={() => {
            setShowForm(false);
            setEditingActivo(null);
          }}
          onSuccess={handleFormSuccess}
        />
      )}

      <ImportModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onSuccess={() => {
          setShowImportModal(false);
          fetchActivos();
        }}
        title="Importar Activos Fijos desde Excel/CSV"
        endpoint="/activos/importar"
        plantillaEndpoint="/activos/plantilla"
        columnas={[
          'placa', 'codigo', 'nombre_activo', 'fecha_ingreso', 'fecha_adquisicion',
          'tipo_ingreso', 'estado', 'valor_adquisicion', 'vida_util_meses'
        ]}
      />
    </div>
  );
};

export default ActivosList;