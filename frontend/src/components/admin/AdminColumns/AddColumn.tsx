import React, { useState } from 'react';
import { useApi } from '../../../hooks/useApi';
import toast from 'react-hot-toast';

const AddColumn: React.FC = () => {
  const [tabla, setTabla] = useState('');
  const [columna, setColumna] = useState('');
  const [tipo, setTipo] = useState('VARCHAR(255)');
  const [nullable, setNullable] = useState(true);
  const [defaultValue, setDefaultValue] = useState('');
  const { post } = useApi();

  const tablasPermitidas = [
    'usuarios', 'activos_fijos', 'libros', 'plantillas_correo',
    'prestamos_libros', 'prestamos_equipos', 'permisos_bibliotecario'
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tabla || !columna) {
      toast.error('Completa todos los campos');
      return;
    }
    try {
      await post('/admin/add-column', {
        tabla,
        columna,
        tipo,
        nullable,
        default: defaultValue || null,
      });
      toast.success('Columna agregada exitosamente');
      setColumna('');
      setDefaultValue('');
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Error al agregar columna');
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-[#18668F] mb-6">Agregar Nueva Columna</h2>
      <div className="bg-white p-6 rounded-lg shadow max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Tabla</label>
            <select
              value={tabla}
              onChange={(e) => setTabla(e.target.value)}
              className="w-full px-4 py-2 border rounded-md"
              required
            >
              <option value="">Seleccionar tabla...</option>
              {tablasPermitidas.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Nombre de Columna</label>
            <input
              type="text"
              value={columna}
              onChange={(e) => setColumna(e.target.value)}
              placeholder="ej. editorial"
              className="w-full px-4 py-2 border rounded-md"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Tipo de Dato</label>
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value)}
              className="w-full px-4 py-2 border rounded-md"
            >
              <option value="VARCHAR(255)">VARCHAR(255)</option>
              <option value="TEXT">TEXT</option>
              <option value="INT">INT</option>
              <option value="DECIMAL(15,2)">DECIMAL(15,2)</option>
              <option value="DATE">DATE</option>
              <option value="BOOLEAN">BOOLEAN</option>
            </select>
          </div>
          <div>
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={nullable}
                onChange={(e) => setNullable(e.target.checked)}
                className="rounded"
              />
              <span className="text-sm text-gray-700">Permitir NULL</span>
            </label>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Valor por Defecto (opcional)</label>
            <input
              type="text"
              value={defaultValue}
              onChange={(e) => setDefaultValue(e.target.value)}
              placeholder="ej. 'Sin editorial'"
              className="w-full px-4 py-2 border rounded-md"
            />
          </div>
          <button
            type="submit"
            className="bg-[#18668F] hover:bg-[#0D4A6B] text-white px-6 py-2 rounded-md"
          >
            Agregar Columna
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddColumn;