import React, { useEffect, useState } from 'react';
import { useApi } from '../../../hooks/useApi';
import { Usuario } from '../../../types';
import toast from 'react-hot-toast';
import UsuarioForm from './UsuarioForm';
import PermisosModal from './PermisosModal';

const UsuariosList: React.FC = () => {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState<Usuario | null>(null);
  const [selectedUser, setSelectedUser] = useState<Usuario | null>(null);
  const [showPermisos, setShowPermisos] = useState(false);
  const { get, delete: deleteRequest } = useApi();

  useEffect(() => {
    fetchUsuarios();
  }, []);

  const fetchUsuarios = async () => {
    try {
      const data = await get<Usuario[]>('/usuarios');
      setUsuarios(data);
    } catch (error) {
      toast.error('Error al cargar usuarios');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingUser(null);
    setShowForm(true);
  };

  const handleEdit = (user: Usuario) => {
    setEditingUser(user);
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('¿Eliminar este usuario permanentemente?')) return;
    try {
      await deleteRequest(`/usuarios/${id}`);
      toast.success('Usuario eliminado');
      fetchUsuarios();
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Error al eliminar');
    }
  };

  const handlePermisos = (user: Usuario) => {
    if (user.rol !== 'bibliotecario') {
      toast.error('Solo los bibliotecarios tienen permisos gestionables');
      return;
    }
    setSelectedUser(user);
    setShowPermisos(true);
  };

  const handleFormSuccess = () => {
    setShowForm(false);
    fetchUsuarios();
  };

  const handlePermisosSuccess = () => {
    setShowPermisos(false);
    toast.success('Permisos actualizados');
  };

  if (loading) return <div className="text-center py-10">Cargando usuarios...</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-heading text-[#18668F]">Gestión de Usuarios</h2>
        <button
          onClick={handleCreate}
          className="bg-[#F5A51D] hover:bg-[#E09414] text-white px-4 py-2 rounded-md transition-colors"
        >
          + Nuevo Usuario
        </button>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Usuario</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nombre</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rol</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estado</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {usuarios.map((user) => (
              <tr key={user.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 text-sm font-mono">{user.usuario}</td>
                <td className="px-6 py-4 text-sm font-medium">{user.nombre}</td>
                <td className="px-6 py-4 text-sm">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    user.rol === 'administrador'
                      ? 'bg-[#18668F] text-white'
                      : 'bg-[#F5A51D] text-white'
                  }`}>
                    {user.rol}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    user.activo
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {user.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td className="px-6 py-4 text-right text-sm space-x-2">
                  <button
                    onClick={() => handleEdit(user)}
                    className="text-[#18668F] hover:text-[#0D4A6B]"
                  >
                    Editar
                  </button>
                  {user.rol === 'bibliotecario' && (
                    <button
                      onClick={() => handlePermisos(user)}
                      className="text-[#F5A51D] hover:text-[#E09414]"
                    >
                      Permisos
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(user.id)}
                    className="text-red-600 hover:text-red-800"
                  >
                    Eliminar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showForm && (
        <UsuarioForm
          user={editingUser}
          onClose={() => setShowForm(false)}
          onSuccess={handleFormSuccess}
        />
      )}

      {showPermisos && selectedUser && (
        <PermisosModal
          userId={selectedUser.id}
          userName={selectedUser.nombre}
          onClose={() => setShowPermisos(false)}
          onSuccess={handlePermisosSuccess}
        />
      )}
    </div>
  );
};

export default UsuariosList;