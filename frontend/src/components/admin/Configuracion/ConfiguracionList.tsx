import React, { useEffect, useState } from 'react';
import { useApi } from '../../../hooks/useApi';
import toast from 'react-hot-toast';

const ConfiguracionList: React.FC = () => {
  const [config, setConfig] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [editando, setEditando] = useState<string | null>(null);
  const [valorEdit, setValorEdit] = useState('');
  const { get, put } = useApi();

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const data = await get('/admin/configuracion');
      setConfig(data);
    } catch (error) {
      toast.error('Error al cargar configuración');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (clave: string, valor: string) => {
    setEditando(clave);
    setValorEdit(valor);
  };

  const handleSave = async (clave: string) => {
    try {
      await put(`/admin/configuracion/${clave}`, { valor: valorEdit });
      toast.success('Configuración actualizada');
      setConfig({ ...config, [clave]: valorEdit });
      setEditando(null);
    } catch (error) {
      toast.error('Error al guardar');
    }
  };

  if (loading) return <div className="text-center py-10">Cargando configuración...</div>;

  return (
    <div>
      <h2 className="text-2xl font-heading text-[#18668F] mb-6">Configuración del Sistema</h2>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Clave</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Valor</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {Object.entries(config).map(([clave, valor]) => (
              <tr key={clave} className="hover:bg-gray-50">
                <td className="px-6 py-4 text-sm font-medium">{clave}</td>
                <td className="px-6 py-4 text-sm">
                  {editando === clave ? (
                    <input
                      type="text"
                      value={valorEdit}
                      onChange={(e) => setValorEdit(e.target.value)}
                      className="w-full px-3 py-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F5A51D]"
                    />
                  ) : (
                    valor
                  )}
                </td>
                <td className="px-6 py-4 text-right text-sm space-x-2">
                  {editando === clave ? (
                    <>
                      <button
                        onClick={() => handleSave(clave)}
                        className="text-green-600 hover:text-green-800"
                      >
                        Guardar
                      </button>
                      <button
                        onClick={() => setEditando(null)}
                        className="text-gray-600 hover:text-gray-800"
                      >
                        Cancelar
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => handleEdit(clave, valor)}
                      className="text-[#18668F] hover:text-[#0D4A6B]"
                    >
                      Editar
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ConfiguracionList;