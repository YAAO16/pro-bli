import React, { useState, useEffect } from 'react';
import { useApi } from '../../../hooks/useApi';
import { Libro, PrestamoLibro } from '../../../types';
import toast from 'react-hot-toast';

interface PrestamoLibroFormProps {
  onClose: () => void;
  onSuccess: () => void;
  editData?: PrestamoLibro | null;
}

const PrestamoLibroForm: React.FC<PrestamoLibroFormProps> = ({ onClose, onSuccess, editData }) => {
  const [identificacion, setIdentificacion] = useState(editData?.identificacion || '');
  const [nombreCompleto, setNombreCompleto] = useState(editData?.nombre_completo || '');
  const [correo, setCorreo] = useState(editData?.correo_electronico || '');
  const [telefono, setTelefono] = useState(editData?.telefono || '');
  const [libroId, setLibroId] = useState<string>(editData?.libro_id?.toString() || '');
  const [fechaDevolucion, setFechaDevolucion] = useState(editData?.fecha_devolucion_esperada || '');
  const [fechaDevolucionReal, setFechaDevolucionReal] = useState(editData?.fecha_devolucion_real || '');
  const [estado, setEstado] = useState<'prestado' | 'devuelto' | 'vencido' | 'extraviado'>(
    (editData?.estado as any) || 'prestado'
  );
  const [observaciones, setObservaciones] = useState(editData?.observaciones || '');
  const [libros, setLibros] = useState<Libro[]>([]);
  const [loading, setLoading] = useState(false);
  const [cargandoLibros, setCargandoLibros] = useState(true);
  const [buscando, setBuscando] = useState(false);
  const { get, post, put } = useApi();

  useEffect(() => {
    fetchLibros();
  }, []);

  const fetchLibros = async () => {
    try {
      const data = await get<Libro[]>('/libros');
      setLibros(data);
    } catch (error) {
      toast.error('Error al cargar libros');
    } finally {
      setCargandoLibros(false);
    }
  };

  const buscarPersona = async () => {
    if (!identificacion || identificacion.length < 4) {
      toast('Escribe al menos 4 caracteres para buscar');
      return;
    }

    setBuscando(true);
    try {
      const prestamos = await get<PrestamoLibro[]>(`/prestamos-libros?identificacion=${identificacion}`);
      
      if (prestamos && prestamos.length > 0) {
        const ultimo = prestamos[prestamos.length - 1];
        setNombreCompleto(ultimo.nombre_completo || '');
        setCorreo(ultimo.correo_electronico || '');
        setTelefono(ultimo.telefono || '');
        toast.success('Datos de la persona cargados automáticamente');
      } else {
        toast('No se encontraron registros previos. Completa los datos manualmente.');
      }
    } catch (error) {
      console.error('Error al buscar persona:', error);
      toast.error('Error al buscar la persona');
    } finally {
      setBuscando(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (!identificacion || !nombreCompleto || !correo || !telefono || !libroId || !fechaDevolucion) {
      toast.error('Todos los campos obligatorios deben estar llenos');
      setLoading(false);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(correo)) {
      toast.error('El correo electrónico no es válido');
      setLoading(false);
      return;
    }

    const data = {
      identificacion,
      nombre_completo: nombreCompleto,
      correo_electronico: correo,
      telefono,
      libro_id: parseInt(libroId),
      fecha_devolucion_esperada: fechaDevolucion,
      fecha_devolucion_real: fechaDevolucionReal || null,
      estado,
      observaciones: observaciones || null,
    };

    try {
      if (editData) {
        await put(`/prestamos-libros/${editData.id}`, data);
        toast.success('Préstamo actualizado correctamente');
      } else {
        await post('/prestamos-libros', data);
        toast.success('Préstamo creado correctamente');
      }
      onSuccess();
    } catch (error: any) {
      console.error('❌ Error detallado:', error.response?.data);
      if (error.response?.status === 422) {
        const detail = error.response.data.detail;
        if (Array.isArray(detail)) {
          const msg = detail.map((e: any) => `${e.loc.join('.')}: ${e.msg}`).join('\n');
          toast.error(`Error de validación:\n${msg}`);
        } else {
          toast.error(detail || 'Error de validación');
        }
      } else {
        toast.error(error.response?.data?.detail || 'Error al guardar préstamo');
      }
    } finally {
      setLoading(false);
    }
  };

  if (cargandoLibros) return <div className="text-center py-4 text-sm">Cargando libros...</div>;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-sm p-4 max-h-[90vh] overflow-y-auto">
        <h3 className="text-lg font-bold text-[#18668F] mb-3">
          {editData ? 'Editar Préstamo de Libro' : 'Nuevo Préstamo de Libro'}
        </h3>

        <form onSubmit={handleSubmit} className="space-y-3">
          {/* Identificación (solo lectura en edición) */}
          <div>
            <label className="block text-xs font-medium text-gray-700">
              Identificación *
              {!editData && <span className="ml-1 text-[10px] text-gray-400">(busca automáticamente)</span>}
            </label>
            <div className="flex gap-1">
              <input
                type="text"
                value={identificacion}
                onChange={(e) => setIdentificacion(e.target.value)}
                onBlur={() => { if (identificacion.length >= 4) buscarPersona(); }}
                className="flex-1 px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D] text-sm"
                required
                disabled={!!editData}
              />
              {!editData && (
                <button
                  type="button"
                  onClick={buscarPersona}
                  disabled={buscando || identificacion.length < 4}
                  className="px-2 py-1.5 text-xs bg-[#18668F] text-white rounded-md hover:bg-[#0D4A6B] disabled:opacity-50"
                >
                  {buscando ? '...' : 'Buscar'}
                </button>
              )}
            </div>
          </div>

          {/* Datos del prestatario (solo lectura en edición) */}
          <div>
            <label className="block text-xs font-medium text-gray-700">Nombre completo *</label>
            <input
              type="text"
              value={nombreCompleto}
              onChange={(e) => setNombreCompleto(e.target.value)}
              className="w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D] text-sm"
              required
              disabled={!!editData}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700">Correo electrónico *</label>
            <input
              type="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              className="w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D] text-sm"
              required
              disabled={!!editData}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700">Teléfono *</label>
            <input
              type="text"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              className="w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D] text-sm"
              required
              disabled={!!editData}
            />
          </div>

          {/* Material (solo lectura en edición) */}
          <div>
            <label className="block text-xs font-medium text-gray-700">Libro *</label>
            <select
              value={libroId}
              onChange={(e) => setLibroId(e.target.value)}
              className="w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D] text-sm"
              required
              disabled={!!editData}
            >
              <option value="">Selecciona un libro</option>
              {libros.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.codigo} - {l.titulo}
                </option>
              ))}
            </select>
          </div>

          {/* CAMPOS EDITABLES */}
          <div>
            <label className="block text-xs font-medium text-gray-700">Fecha de devolución esperada *</label>
            <input
              type="date"
              value={fechaDevolucion}
              onChange={(e) => setFechaDevolucion(e.target.value)}
              className="w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D] text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700">Fecha de devolución real</label>
            <input
              type="date"
              value={fechaDevolucionReal}
              onChange={(e) => setFechaDevolucionReal(e.target.value)}
              className="w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700">Estado</label>
            <select
              value={estado}
              onChange={(e) => setEstado(e.target.value as 'prestado' | 'devuelto' | 'vencido' | 'extraviado')}
              className="w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D] text-sm"
            >
              <option value="prestado">Prestado</option>
              <option value="devuelto">Devuelto</option>
              <option value="vencido">Vencido</option>
              <option value="extraviado">Extraviado</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700">Observaciones</label>
            <textarea
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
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
              {loading ? 'Guardando...' : editData ? 'Actualizar' : 'Crear'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PrestamoLibroForm;