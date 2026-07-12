import React, { useEffect, useState } from 'react';
import { useApi } from '../../../hooks/useApi';
import { Libro } from '../../../types';
import toast from 'react-hot-toast';
import Card from '../../ui/Card';
import SearchBar from '../../ui/SearchBar';
import ActionButton from '../../ui/ActionButton';
import Pagination from '../../ui/Pagination';
import { PlusIcon } from '@heroicons/react/24/outline';
import LibroForm from './LibroForm';
import ImportModal from '../../ui/ImportModal';

const LibrosList: React.FC = () => {
  const [libros, setLibros] = useState<Libro[]>([]);
  const [filtered, setFiltered] = useState<Libro[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingLibro, setEditingLibro] = useState<Libro | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);

  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const { get, delete: deleteRequest } = useApi();

  useEffect(() => {
    fetchLibros();
  }, []);

  const fetchLibros = async () => {
    try {
      const data = await get<Libro[]>('/libros');
      setLibros(data);
      setFiltered(data);
      setCurrentPage(1);
    } catch (error) {
      toast.error('Error al cargar libros');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (query: string) => {
    if (!query.trim()) {
      setFiltered(libros);
      setCurrentPage(1);
      return;
    }
    const q = query.toLowerCase();
    const result = libros.filter(l =>
      l.codigo.toLowerCase().includes(q) ||
      l.titulo.toLowerCase().includes(q) ||
      (l.autor && l.autor.toLowerCase().includes(q))
    );
    setFiltered(result);
    setCurrentPage(1);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('¿Eliminar este libro?')) return;
    try {
      await deleteRequest(`/libros/${id}`);
      toast.success('Libro eliminado');
      fetchLibros();
    } catch (error) {
      toast.error('Error al eliminar');
    }
  };

  const handleEdit = (libro: Libro) => {
    setEditingLibro(libro);
    setShowForm(true);
  };

  const handleFormSuccess = () => {
    setShowForm(false);
    setEditingLibro(null);
    fetchLibros();
  };

  // Obtener items de la página actual
  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, filtered.length);
  const currentItems = filtered.slice(startIndex, endIndex);

  if (loading) return <div className="text-center py-10">Cargando libros...</div>;

  return (
    <div className="space-y-6">
      <Card
        title="Catálogo de Libros"
        subtitle={`${filtered.length} libros registrados`}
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
                setEditingLibro(null);
                setShowForm(true);
              }}
              className="flex items-center gap-1 bg-[#F5A51D] hover:bg-[#E09414] text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              <PlusIcon className="h-4 w-4" />
              Nuevo Libro
            </button>
          </>
        }
      >
        <div className="mb-4">
          <SearchBar onSearch={handleSearch} placeholder="Buscar por código, título o autor..." />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase">Código</th>
                <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase">Título</th>
                <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase">Autor</th>
                <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase">Ubicación</th>
                <th className="text-right py-3 px-3 text-xs font-medium text-gray-500 uppercase">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {currentItems.map((libro) => (
                <tr key={libro.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                  <td className="py-3 px-3 text-sm font-mono text-[#18668F]">{libro.codigo}</td>
                  <td className="py-3 px-3 text-sm font-medium text-gray-800">{libro.titulo}</td>
                  <td className="py-3 px-3 text-sm text-gray-600">{libro.autor || '-'}</td>
                  <td className="py-3 px-3 text-sm text-gray-600">{libro.ubicacion || '-'}</td>
                  <td className="py-3 px-3 text-right space-x-1">
                    <ActionButton type="edit" onClick={() => handleEdit(libro)} />
                    <ActionButton type="delete" onClick={() => handleDelete(libro.id)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="text-center py-8 text-gray-500">No se encontraron libros</div>
          )}
        </div>

        {/* Paginación */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          className="mt-4"
        />
      </Card>

      {showForm && (
        <LibroForm
          libro={editingLibro}
          onClose={() => {
            setShowForm(false);
            setEditingLibro(null);
          }}
          onSuccess={handleFormSuccess}
        />
      )}

      {showImportModal && (
        <ImportModal
          isOpen={showImportModal}
          onClose={() => setShowImportModal(false)}
          onSuccess={() => {
            setShowImportModal(false);
            fetchLibros();
          }}
          title="Importar Libros desde Excel/CSV"
          endpoint="/libros/importar"
          plantillaEndpoint="/libros/plantilla" 
          columnas={['codigo', 'titulo', 'autor', 'ubicacion', 'observacion']}
        />
      )}
    </div>
  );
};

export default LibrosList;