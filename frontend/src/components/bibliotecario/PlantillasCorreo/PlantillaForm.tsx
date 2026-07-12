import React, { useState } from 'react';
import { useApi } from '../../../hooks/useApi';
import toast from 'react-hot-toast';

interface PlantillaFormProps {
  onClose: () => void;
  onSuccess: () => void;
  editData?: any;
}

const PlantillaForm: React.FC<PlantillaFormProps> = ({ onClose, onSuccess, editData }) => {
  const [nombre, setNombre] = useState(editData?.nombre || '');
  const [asunto, setAsunto] = useState(editData?.asunto || '');
  const [cuerpo, setCuerpo] = useState(editData?.cuerpo || '');
  const [imagenPie, setImagenPie] = useState(editData?.imagen_pie_pagina || '');
  const [activo, setActivo] = useState(editData?.activo !== undefined ? editData.activo : true);
  const [loading, setLoading] = useState(false);
  const { post, put } = useApi();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (!nombre || !asunto || !cuerpo) {
      toast.error('Nombre, asunto y cuerpo son obligatorios');
      setLoading(false);
      return;
    }

    const data = {
      nombre,
      asunto,
      cuerpo,
      imagen_pie_pagina: imagenPie || null,
      activo,
    };

    try {
      if (editData) {
        await put(`/plantillas-correo/${editData.id}`, data);
        toast.success('Plantilla actualizada');
      } else {
        await post('/plantillas-correo', data);
        toast.success('Plantilla creada');
      }
      onSuccess();
    } catch (error: any) {
      console.error('Error:', error.response?.data);
      toast.error(error.response?.data?.detail || 'Error al guardar plantilla');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
        <h3 className="text-xl font-bold text-[#18668F] mb-4">
          {editData ? 'Editar Plantilla' : 'Nueva Plantilla'}
        </h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Nombre *</label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D]"
              required
              placeholder="Ej: recordatorio_prestamo"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Asunto *</label>
            <input
              type="text"
              value={asunto}
              onChange={(e) => setAsunto(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D]"
              required
              placeholder="Recordatorio de devolución de préstamo"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Cuerpo (HTML) *</label>
            <textarea
              value={cuerpo}
              onChange={(e) => setCuerpo(e.target.value)}
              rows={6}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D] font-mono text-sm"
              required
              placeholder="&lt;p&gt;Estimado/a {nombre_completo}&lt;/p&gt; ..."
            />
            <p className="text-xs text-gray-500 mt-1">
              Variables disponibles: {'{nombre_completo}'}, {'{fecha_devolucion_esperada}'}, {'{imagen_pie}'}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Ruta de imagen para pie de página</label>
            <input
              type="text"
              value={imagenPie}
              onChange={(e) => setImagenPie(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D]"
              placeholder="/imagenes/pie_biblioteca.png"
            />
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              checked={activo}
              onChange={(e) => setActivo(e.target.checked)}
              className="h-4 w-4 text-[#F5A51D] focus:ring-[#F5A51D] border-gray-300 rounded"
            />
            <label className="ml-2 block text-sm text-gray-700">Activo</label>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 border border-gray-300 rounded-md"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="bg-[#F5A51D] hover:bg-[#E09414] text-white px-4 py-2 rounded-md disabled:opacity-50"
            >
              {loading ? 'Guardando...' : editData ? 'Actualizar' : 'Crear'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PlantillaForm;