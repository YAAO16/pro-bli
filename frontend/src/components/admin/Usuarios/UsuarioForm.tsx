import React, { useState, useEffect } from 'react';
import { useApi } from '../../../hooks/useApi';
import { Usuario } from '../../../types';
import toast from 'react-hot-toast';

interface UsuarioFormProps {
  user: Usuario | null;
  onClose: () => void;
  onSuccess: () => void;
}

const UsuarioForm: React.FC<UsuarioFormProps> = ({ user, onClose, onSuccess }) => {
  const [nombre, setNombre] = useState('');
  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState<'administrador' | 'bibliotecario'>('bibliotecario');
  const [activo, setActivo] = useState(true);
  const [loading, setLoading] = useState(false);
  const { post, put } = useApi();

  useEffect(() => {
    if (user) {
      setNombre(user.nombre);
      setUsuario(user.usuario);
      setRol(user.rol);
      setActivo(user.activo);
    } else {
      setNombre('');
      setUsuario('');
      setPassword('');
      setRol('bibliotecario');
      setActivo(true);
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (user) {
        // Editar usuario
        const data: any = { nombre, usuario, rol, activo };
        if (password) data.password = password;
        await put(`/usuarios/${user.id}`, data);
        toast.success('Usuario actualizado');
      } else {
        // Crear usuario
        await post('/usuarios', {
          nombre,
          usuario,
          password: password || 'password123',
          rol,
        });
        toast.success('Usuario creado');
      }
      onSuccess();
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Error al guardar usuario');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
        <h3 className="text-xl font-bold text-[#18668F] mb-4">
          {user ? 'Editar Usuario' : 'Nuevo Usuario'}
        </h3>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Nombre completo</label>
              <input
                type="text"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D]"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Usuario</label>
              <input
                type="text"
                value={usuario}
                onChange={(e) => setUsuario(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D]"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Contraseña {user && '(dejar vacío para mantener)'}
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D]"
                placeholder={user ? 'Nueva contraseña' : 'Contraseña (mínimo 6 caracteres)'}
                minLength={6}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Rol</label>
              <select
                value={rol}
                onChange={(e) => setRol(e.target.value as 'administrador' | 'bibliotecario')}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D]"
              >
                <option value="administrador">Administrador</option>
                <option value="bibliotecario">Bibliotecario</option>
              </select>
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                checked={activo}
                onChange={(e) => setActivo(e.target.checked)}
                className="h-4 w-4 text-[#F5A51D] focus:ring-[#F5A51D] border-gray-300 rounded"
              />
              <label className="ml-2 block text-sm text-gray-700">Usuario activo</label>
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-6">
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
              {loading ? 'Guardando...' : user ? 'Actualizar' : 'Crear'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UsuarioForm;