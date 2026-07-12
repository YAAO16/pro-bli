import React, { useEffect, useState } from 'react';
import { useApi } from '../../../hooks/useApi';
import { Permiso, PERMISOS_DISPONIBLES, Usuario } from '../../../types';
import toast from 'react-hot-toast';

const PermisosManager: React.FC = () => {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [selectedUser, setSelectedUser] = useState<number | null>(null);
  const [permisos, setPermisos] = useState<Permiso[]>([]);
  const [loading, setLoading] = useState(true);
  const { get, post, delete: deleteRequest } = useApi();

  useEffect(() => {
    fetchUsuarios();
  }, []);

  useEffect(() => {
    if (selectedUser) {
      fetchPermisos(selectedUser);
    }
  }, [selectedUser]);

  const fetchUsuarios = async () => {
    try {
      const data = await get('/usuarios');
      // Filtrar solo bibliotecarios
      const bibliotecarios = data.filter((u: Usuario) => u.rol === 'bibliotecario');
      setUsuarios(bibliotecarios);
      if (bibliotecarios.length > 0) {
        setSelectedUser(bibliotecarios[0].id);
      }
    } catch (error) {
      toast.error('Error al cargar usuarios');
    } finally {
      setLoading(false);
    }
  };

  const fetchPermisos = async (usuarioId: number) => {
    try {
      const data = await get(`/usuarios/permisos/usuario/${usuarioId}`);
      setPermisos(data);
    } catch (error) {
      toast.error('Error al cargar permisos');
    }
  };

  const handleTogglePermiso = async (permisoNombre: string) => {
    if (!selectedUser) return;

    const existing = permisos.find(p => p.permiso === permisoNombre);
    
    try {
      if (existing) {
        // Si existe y está activo, lo desactivamos
        if (existing.activo) {
          await deleteRequest(`/usuarios/permisos/${existing.id}`);
          toast.success(`Permiso ${permisoNombre} desactivado`);
        } else {
          // Si existe pero está inactivo, lo reactivamos
          await post(`/usuarios/permisos`, {
            usuario_id: selectedUser,
            permiso: permisoNombre
          });
          toast.success(`Permiso ${permisoNombre} activado`);
        }
      } else {
        // Si no existe, lo creamos
        await post(`/usuarios/permisos`, {
          usuario_id: selectedUser,
          permiso: permisoNombre
        });
        toast.success(`Permiso ${permisoNombre} asignado`);
      }
      // Recargar permisos
      fetchPermisos(selectedUser);
    } catch (error) {
      toast.error('Error al modificar permiso');
    }
  };

  const isPermisoActivo = (permisoNombre: string) => {
    return permisos.some(p => p.permiso === permisoNombre && p.activo);
  };

  if (loading) {
    return <div className="text-center py-10">Cargando...</div>;
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-heading text-[#18668F] mb-6">Gestión de Permisos</h1>
      
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Seleccionar Bibliotecario
          </label>
          <select
            value={selectedUser || ''}
            onChange={(e) => setSelectedUser(Number(e.target.value))}
            className="w-full md:w-64 px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D]"
          >
            {usuarios.map((user) => (
              <option key={user.id} value={user.id}>
                {user.nombre} ({user.usuario})
              </option>
            ))}
          </select>
        </div>

        <div>
          <h3 className="text-lg font-semibold text-gray-700 mb-4">Permisos Disponibles</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {PERMISOS_DISPONIBLES.map((permiso) => {
              const activo = isPermisoActivo(permiso);
              return (
                <div
                  key={permiso}
                  className="flex items-center justify-between p-3 border rounded-md hover:bg-gray-50 transition-colors"
                >
                  <span className="text-sm text-gray-700 capitalize">
                    {permiso.replace(/_/g, ' ')}
                  </span>
                  <button
                    onClick={() => handleTogglePermiso(permiso)}
                    className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                      activo
                        ? 'bg-green-100 text-green-700 hover:bg-green-200'
                        : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                    }`}
                  >
                    {activo ? '✓ Activo' : 'Inactivo'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PermisosManager;