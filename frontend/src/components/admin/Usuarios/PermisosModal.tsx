import React, { useEffect, useState } from 'react';
import { useApi } from '../../../hooks/useApi';
import toast from 'react-hot-toast';

interface PermisosModalProps {
  userId: number;
  userName: string;
  onClose: () => void;
  onSuccess: () => void;
}

// Lista de permisos disponibles
const PERMISOS_DISPONIBLES = [
  { id: 'crear_libro', label: 'Crear libros' },
  { id: 'editar_libro', label: 'Editar libros' },
  { id: 'eliminar_libro', label: 'Eliminar libros' },
  { id: 'crear_activo', label: 'Crear activos' },
  { id: 'editar_activo', label: 'Editar activos' },
  { id: 'eliminar_activo', label: 'Eliminar activos' },
  { id: 'crear_prestamo_libro', label: 'Crear préstamos de libros' },
  { id: 'editar_prestamo_libro', label: 'Editar préstamos de libros' },
  { id: 'eliminar_prestamo_libro', label: 'Eliminar préstamos de libros' },
  { id: 'crear_prestamo_equipo', label: 'Crear préstamos de equipos' },
  { id: 'editar_prestamo_equipo', label: 'Editar préstamos de equipos' },
  { id: 'eliminar_prestamo_equipo', label: 'Eliminar préstamos de equipos' },
  { id: 'crear_plantilla', label: 'Crear plantillas de correo' },
  { id: 'editar_plantilla', label: 'Editar plantillas de correo' },
  { id: 'eliminar_plantilla', label: 'Eliminar plantillas de correo' },
];

// Definir el tipo PermisoEstado para que incluya label
interface PermisoEstado {
  permiso: string;
  label: string;
  activo: boolean;
  id?: number;
}

const PermisosModal: React.FC<PermisosModalProps> = ({ userId, userName, onClose, onSuccess }) => {
  const [permisos, setPermisos] = useState<PermisoEstado[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { get, post, delete: deleteRequest } = useApi();

  useEffect(() => {
    fetchPermisos();
  }, []);

  const fetchPermisos = async () => {
    try {
      const permisosActivos = await get<{ id: number; permiso: string }[]>(
        `/usuarios/permisos/usuario/${userId}`
      );

      const estadoPermisos = PERMISOS_DISPONIBLES.map((p) => {
        const activo = permisosActivos.find((ap) => ap.permiso === p.id);
        return {
          permiso: p.id,
          label: p.label,
          activo: !!activo,
          id: activo?.id,
        };
      });
      setPermisos(estadoPermisos);
    } catch (error) {
      toast.error('Error al cargar permisos');
    } finally {
      setLoading(false);
    }
  };

  const togglePermiso = async (permiso: string, activo: boolean, id?: number) => {
    try {
      setSaving(true);
      if (activo) {
        await post('/usuarios/permisos', {
          usuario_id: userId,
          permiso,
        });
      } else {
        if (id) {
          await deleteRequest(`/usuarios/permisos/${id}`);
        } else {
          toast.error('No se puede desactivar un permiso sin ID');
          return;
        }
      }
      setPermisos((prev) =>
        prev.map((p) =>
          p.permiso === permiso ? { ...p, activo, id: activo ? p.id : undefined } : p
        )
      );
      toast.success(activo ? 'Permiso activado' : 'Permiso desactivado');
      // Llamar onSuccess si se desea refrescar la lista padre
      onSuccess();
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Error al cambiar permiso');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-8">Cargando permisos...</div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold text-[#18668F]">
            Permisos de {userName}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            ✕
          </button>
        </div>

        <div className="space-y-2">
          {permisos.map((p) => (
            <div
              key={p.permiso}
              className="flex items-center justify-between py-2 border-b border-gray-100"
            >
              <span className="text-sm text-gray-700">{p.label}</span>
              <button
                onClick={() => togglePermiso(p.permiso, !p.activo, p.id)}
                disabled={saving}
                className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                  p.activo
                    ? 'bg-green-100 text-green-800 hover:bg-green-200'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {p.activo ? 'Activado' : 'Desactivado'}
              </button>
            </div>
          ))}
        </div>

        <div className="flex justify-end mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-md text-gray-700"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

export default PermisosModal;