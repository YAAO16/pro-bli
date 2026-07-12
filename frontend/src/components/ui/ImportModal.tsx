import React, { useState, useRef } from 'react';
import { useApi } from '../../hooks/useApi';
import toast from 'react-hot-toast';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  title: string;
  endpoint: string;
  plantillaEndpoint: string;
  columnas: string[];
}

const ImportModal: React.FC<ImportModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  title,
  endpoint,
  plantillaEndpoint,
  columnas,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [resultado, setResultado] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { post } = useApi();
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
      setResultado(null);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      toast.error('Selecciona un archivo primero');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    setResultado(null);

    try {
      const response = await post(endpoint, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 120000,
      });
      setResultado(response);
      toast.success(response.mensaje || 'Importación completada');
      
      if (response.errores && response.errores.length > 0) {
        toast.error(`Hay ${response.errores.length} errores. Revisa el detalle.`);
      } else {
        setTimeout(() => {
          onSuccess();
          onClose();
        }, 1500);
      }
    } catch (error: any) {
      console.error('Error en importación:', error);
      toast.error(error.response?.data?.detail || 'Error al importar');
      setResultado({ errores: [error.response?.data?.detail || 'Error desconocido'] });
    } finally {
      setUploading(false);
    }
  };

  const downloadPlantilla = async () => {
    try {
      const token = localStorage.getItem('access_token');
      if (!token) {
        toast.error('No estás autenticado');
        return;
      }
      const response = await fetch(`${API_URL}${plantillaEndpoint}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      // Extraer nombre del archivo
      const contentDisposition = response.headers.get('Content-Disposition');
      let filename = 'plantilla.xlsx';
      if (contentDisposition) {
        const match = contentDisposition.match(/filename="?([^"]+)"?/);
        if (match) filename = match[1];
      }
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toast.success('Plantilla descargada');
    } catch (error) {
      console.error('Error al descargar plantilla:', error);
      toast.error('Error al descargar plantilla');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
        <h3 className="text-lg font-bold text-[#18668F] mb-4">{title}</h3>

        <div className="space-y-4">
          <div>
            <p className="text-sm text-gray-600 mb-2">
              Columnas esperadas en el archivo:
            </p>
            <div className="bg-gray-50 p-2 rounded text-sm font-mono text-gray-700 break-all">
              {columnas.join(' | ')}
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={downloadPlantilla}
              className="bg-[#18668F] hover:bg-[#0D4A6B] text-white px-4 py-2 rounded-md text-sm"
            >
              📄 Descargar Plantilla
            </button>
          </div>

          <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".xlsx,.xls,.csv"
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="text-[#18668F] hover:underline"
            >
              {file ? file.name : 'Seleccionar archivo'}
            </button>
            {file && (
              <button
                onClick={() => {
                  setFile(null);
                  setResultado(null);
                }}
                className="ml-2 text-red-500 hover:text-red-700"
              >
                ✕
              </button>
            )}
            <p className="text-xs text-gray-400 mt-1">Formatos: .xlsx, .xls, .csv</p>
          </div>

          {uploading && (
            <div className="flex items-center justify-center py-2">
              <svg className="animate-spin h-5 w-5 text-[#18668F] mr-2" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <span className="text-sm text-gray-600">Procesando archivo...</span>
            </div>
          )}

          {resultado && (
            <div className="bg-gray-50 p-3 rounded text-sm max-h-60 overflow-y-auto">
              {resultado.creados !== undefined && (
                <p><strong>Creados:</strong> {resultado.creados || 0}</p>
              )}
              {resultado.actualizados !== undefined && (
                <p><strong>Actualizados:</strong> {resultado.actualizados || 0}</p>
              )}
              {resultado.errores && resultado.errores.length > 0 && (
                <details className="mt-2">
                  <summary className="cursor-pointer text-red-600">
                    Ver {resultado.errores.length} errores
                  </summary>
                  <ul className="list-disc pl-4 text-xs text-red-500 max-h-40 overflow-y-auto">
                    {resultado.errores.map((err: string, i: number) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </details>
              )}
              {!resultado.errores && resultado.mensaje && (
                <p className="text-green-600">{resultado.mensaje}</p>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={onClose}
              disabled={uploading}
              className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-md disabled:opacity-50"
            >
              Cerrar
            </button>
            <button
              onClick={handleUpload}
              disabled={!file || uploading}
              className="px-4 py-2 text-sm bg-[#F5A51D] hover:bg-[#E09414] text-white rounded-md disabled:opacity-50"
            >
              {uploading ? 'Subiendo...' : 'Importar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImportModal;