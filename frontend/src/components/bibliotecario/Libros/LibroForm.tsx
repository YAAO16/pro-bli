import React, { useState } from 'react';
import { useApi } from '../../../hooks/useApi';
import { Libro } from '../../../types';
import toast from 'react-hot-toast';

interface LibroFormProps {
  libro: Libro | null;
  onClose: () => void;
  onSuccess: () => void;
}

const LibroForm: React.FC<LibroFormProps> = ({ libro, onClose, onSuccess }) => {
  const [codigo, setCodigo] = useState(libro?.codigo || '');
  const [titulo, setTitulo] = useState(libro?.titulo || '');
  const [autor, setAutor] = useState(libro?.autor || '');
  const [ubicacion, setUbicacion] = useState(libro?.ubicacion || '');
  const [observacion, setObservacion] = useState(libro?.observacion || '');
  const [loading, setLoading] = useState(false);
  const { post, put } = useApi();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (!codigo || !titulo) {
      toast.error('Código y título son obligatorios');
      setLoading(false);
      return;
    }

    const data = { codigo, titulo, autor: autor || null, ubicacion: ubicacion || null, observacion: observacion || null };

    try {
      if (libro) {
        await put(`/libros/${libro.id}`, data);
        toast.success('Libro actualizado');
      } else {
        await post('/libros', data);
        toast.success('Libro creado');
      }
      onSuccess();
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Error al guardar libro');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-sm p-4 max-h-[90vh] overflow-y-auto">
        <h3 className="text-lg font-bold text-[#18668F] mb-3">
          {libro ? 'Editar Libro' : 'Nuevo Libro'}
        </h3>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-700">Código *</label>
            <input
              type="text"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              className="w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D] text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700">Título *</label>
            <input
              type="text"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              className="w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D] text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700">Autor</label>
            <input
              type="text"
              value={autor}
              onChange={(e) => setAutor(e.target.value)}
              className="w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700">Ubicación</label>
            <input
              type="text"
              value={ubicacion}
              onChange={(e) => setUbicacion(e.target.value)}
              className="w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700">Observación</label>
            <textarea
              value={observacion}
              onChange={(e) => setObservacion(e.target.value)}
              rows={2}
              className="w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D] text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-md"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-3 py-1.5 text-sm bg-[#F5A51D] hover:bg-[#E09414] text-white rounded-md disabled:opacity-50"
            >
              {loading ? 'Guardando...' : libro ? 'Actualizar' : 'Crear'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LibroForm;