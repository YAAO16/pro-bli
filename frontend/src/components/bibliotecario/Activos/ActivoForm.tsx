import React, { useState } from 'react';
import { useApi } from '../../../hooks/useApi';
import { ActivoFijo } from '../../../types';
import toast from 'react-hot-toast';

interface ActivoFormProps {
  activo: ActivoFijo | null;
  onClose: () => void;
  onSuccess: () => void;
}

const ActivoForm: React.FC<ActivoFormProps> = ({ activo, onClose, onSuccess }) => {
  const [placa, setPlaca] = useState(activo?.placa || '');
  const [codigo, setCodigo] = useState(activo?.codigo || '');
  const [nombreActivo, setNombreActivo] = useState(activo?.nombre_activo || '');
  const [fechaIngreso, setFechaIngreso] = useState(activo?.fecha_ingreso || '');
  const [fechaAdquisicion, setFechaAdquisicion] = useState(activo?.fecha_adquisicion || '');
  const [tipoIngreso, setTipoIngreso] = useState(activo?.tipo_ingreso || '');
  const [estado, setEstado] = useState(activo?.estado || 'Activo');
  const [valorAdquisicion, setValorAdquisicion] = useState<string>(activo?.valor_adquisicion?.toString() || '');
  const [vidaUtilMeses, setVidaUtilMeses] = useState<string>(activo?.vida_util_meses?.toString() || '');
  const [loading, setLoading] = useState(false);
  const { post, put } = useApi();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (!placa || !nombreActivo || !fechaIngreso || !fechaAdquisicion || !valorAdquisicion || !vidaUtilMeses) {
      toast.error('Todos los campos obligatorios deben estar llenos');
      setLoading(false);
      return;
    }

    const data = {
      placa,
      codigo: codigo || null,
      nombre_activo: nombreActivo,
      fecha_ingreso: fechaIngreso,
      fecha_adquisicion: fechaAdquisicion,
      tipo_ingreso: tipoIngreso || null,
      estado,
      valor_adquisicion: parseFloat(valorAdquisicion), // ← ahora valorAdquisicion es string
      depreciacion_acumulada: activo?.depreciacion_acumulada || 0,
      vida_util_meses: parseInt(vidaUtilMeses, 10), // ← ahora vidaUtilMeses es string
    };

    try {
      if (activo) {
        await put(`/activos/${activo.id}`, data);
        toast.success('Activo actualizado');
      } else {
        await post('/activos', data);
        toast.success('Activo creado');
      }
      onSuccess();
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Error al guardar activo');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-sm p-4 max-h-[90vh] overflow-y-auto">
        <h3 className="text-lg font-bold text-[#18668F] mb-3">
          {activo ? 'Editar Activo' : 'Nuevo Activo'}
        </h3>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-700">Placa *</label>
            <input
              type="text"
              value={placa}
              onChange={(e) => setPlaca(e.target.value)}
              className="w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D] text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700">Código interno</label>
            <input
              type="text"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              className="w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700">Nombre del activo *</label>
            <input
              type="text"
              value={nombreActivo}
              onChange={(e) => setNombreActivo(e.target.value)}
              className="w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D] text-sm"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-gray-700">Fec. Ingreso *</label>
              <input
                type="date"
                value={fechaIngreso}
                onChange={(e) => setFechaIngreso(e.target.value)}
                className="w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D] text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700">Fec. Adq. *</label>
              <input
                type="date"
                value={fechaAdquisicion}
                onChange={(e) => setFechaAdquisicion(e.target.value)}
                className="w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D] text-sm"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700">Tipo de ingreso</label>
            <input
              type="text"
              value={tipoIngreso}
              onChange={(e) => setTipoIngreso(e.target.value)}
              className="w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D] text-sm"
              placeholder="Compra, Donación, etc."
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700">Estado</label>
            <select
              value={estado}
              onChange={(e) => setEstado(e.target.value)}
              className="w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D] text-sm"
            >
              <option value="Activo">Activo</option>
              <option value="Baja">Baja</option>
              <option value="Mantenimiento">Mantenimiento</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700">Valor adquisición *</label>
            <input
              type="number"
              step="0.01"
              value={valorAdquisicion}
              onChange={(e) => setValorAdquisicion(e.target.value)}
              className="w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D] text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700">Vida útil (meses) *</label>
            <input
              type="number"
              value={vidaUtilMeses}
              onChange={(e) => setVidaUtilMeses(e.target.value)}
              className="w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D] text-sm"
              required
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
              {loading ? 'Guardando...' : activo ? 'Actualizar' : 'Crear'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ActivoForm;