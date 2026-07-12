import React, { useEffect, useState } from 'react';
import { useApi } from '../../../hooks/useApi';
import { PlantillaCorreo } from '../../../types';
import toast from 'react-hot-toast';
import Card from '../../ui/Card';
import StatusBadge from '../../ui/StatusBadge';
import ActionButton from '../../ui/ActionButton';
import Pagination from '../../ui/Pagination';
import { PlusIcon } from '@heroicons/react/24/outline';
import PlantillaForm from './PlantillaForm';

const PlantillasList: React.FC = () => {
  const [plantillas, setPlantillas] = useState<PlantillaCorreo[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editData, setEditData] = useState<any>(null);
  const [previewing, setPreviewing] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const { get, delete: deleteRequest } = useApi();

  useEffect(() => {
    fetchPlantillas();
  }, []);

  const fetchPlantillas = async () => {
    try {
      const data = await get<PlantillaCorreo[]>('/plantillas-correo');
      setPlantillas(data);
      setCurrentPage(1);
    } catch (error) {
      toast.error('Error al cargar plantillas');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('¿Eliminar esta plantilla?')) return;
    try {
      await deleteRequest(`/plantillas-correo/${id}`);
      toast.success('Plantilla eliminada');
      fetchPlantillas();
    } catch (error) {
      toast.error('Error al eliminar');
    }
  };

  const handleEdit = (plantilla: PlantillaCorreo) => {
    setEditData(plantilla);
    setShowForm(true);
  };

  const handleFormSuccess = () => {
    setShowForm(false);
    setEditData(null);
    fetchPlantillas();
  };

  const totalPages = Math.ceil(plantillas.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, plantillas.length);
  const currentItems = plantillas.slice(startIndex, endIndex);

  if (loading) return <div className="text-center py-10">Cargando plantillas...</div>;

  return (
    <div className="space-y-6">
      <Card
        title="Plantillas de Correo"
        subtitle={`${plantillas.length} plantillas`}
        actions={
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-1 bg-[#F5A51D] hover:bg-[#E09414] text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <PlusIcon className="h-4 w-4" />
            Nueva Plantilla
          </button>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase">Nombre</th>
                <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase">Asunto</th>
                <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase">Estado</th>
                <th className="text-right py-3 px-3 text-xs font-medium text-gray-500 uppercase">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {currentItems.map((p) => (
                <tr key={p.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                  <td className="py-3 px-3 text-sm font-medium text-gray-800">{p.nombre}</td>
                  <td className="py-3 px-3 text-sm text-gray-600">{p.asunto}</td>
                  <td className="py-3 px-3 text-sm">
                    <StatusBadge status={p.activo ? 'activo' : 'inactivo'} />
                  </td>
                  <td className="py-3 px-3 text-right space-x-1">
                    <ActionButton type="view" onClick={() => setPreviewing(p.cuerpo)} />
                    <ActionButton type="edit" onClick={() => handleEdit(p)} />
                    <ActionButton type="delete" onClick={() => handleDelete(p.id)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {plantillas.length === 0 && (
            <div className="text-center py-8 text-gray-500">No hay plantillas registradas</div>
          )}
        </div>

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          className="mt-4"
        />
      </Card>

      {previewing && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-[#18668F]">Vista previa</h3>
              <button
                onClick={() => setPreviewing(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
            <div className="border rounded-lg p-4 bg-gray-50">
              <div dangerouslySetInnerHTML={{ __html: previewing }} />
            </div>
          </div>
        </div>
      )}

      {showForm && (
        <PlantillaForm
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

export default PlantillasList;