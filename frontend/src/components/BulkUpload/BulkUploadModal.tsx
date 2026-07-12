import React, { useState, useRef } from 'react';
import {
  DocumentArrowUpIcon,
  XMarkIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import { BulkUploadService, BulkUploadResponse, BulkUploadProgress } from '../../services/bulkUploadService';

interface BulkUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  uploadType: 'books' | 'assets' | 'users';
  onSuccess: (response: BulkUploadResponse) => void;
}

export const BulkUploadModal: React.FC<BulkUploadModalProps> = ({
  isOpen,
  onClose,
  title,
  uploadType,
  onSuccess,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<BulkUploadProgress | null>(null);
  const [result, setResult] = useState<BulkUploadResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    // Validar formato
    if (!BulkUploadService.validateFileFormat(selectedFile)) {
      setError('Por favor, selecciona un archivo XLSX o CSV válido');
      return;
    }

    // Validar tamaño
    if (!BulkUploadService.validateFileSize(selectedFile)) {
      setError('El archivo no debe exceder 10MB');
      return;
    }

    setFile(selectedFile);
    setError(null);
  };

  const handleDownloadTemplate = async () => {
    try {
      let templateBlob: Blob;
      let fileName: string;

      if (uploadType === 'books') {
        templateBlob = await BulkUploadService.downloadBooksTemplate();
        fileName = 'plantilla_libros.xlsx';
      } else if (uploadType === 'assets') {
        templateBlob = await BulkUploadService.downloadAssetsTemplate();
        fileName = 'plantilla_activos.xlsx';
      } else {
        templateBlob = await BulkUploadService.downloadUsersTemplate();
        fileName = 'plantilla_usuarios.xlsx';
      }

      const url = window.URL.createObjectURL(templateBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError('Error al descargar la plantilla');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Por favor, selecciona un archivo');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      let response: BulkUploadResponse;

      if (uploadType === 'books') {
        response = await BulkUploadService.uploadBooks(file, setProgress);
      } else if (uploadType === 'assets') {
        response = await BulkUploadService.uploadAssets(file, setProgress);
      } else {
        response = await BulkUploadService.uploadUsers(file, setProgress);
      }

      setResult(response);
      onSuccess(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setLoading(false);
      setProgress(null);
    }
  };

  const handleClose = () => {
    setFile(null);
    setError(null);
    setResult(null);
    setProgress(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-96 overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-semibold text-gray-900">{title}</h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          {/* Estado de éxito */}
          {result && result.success && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 text-green-600">
                <CheckCircleIcon className="w-8 h-8" />
                <span className="font-medium">¡Carga exitosa!</span>
              </div>
              <div className="bg-green-50 p-4 rounded-lg space-y-2 text-sm">
                <p>
                  <span className="font-medium">Total registros:</span>{' '}
                  {result.total_records}
                </p>
                <p>
                  <span className="font-medium">Exitosos:</span>{' '}
                  <span className="text-green-600 font-bold">
                    {result.successful}
                  </span>
                </p>
                {result.failed > 0 && (
                  <p>
                    <span className="font-medium">Fallidos:</span>{' '}
                    <span className="text-red-600 font-bold">{result.failed}</span>
                  </p>
                )}
              </div>
              {result.errors && result.errors.length > 0 && (
                <div className="bg-red-50 p-4 rounded-lg">
                  <h4 className="font-medium text-red-900 mb-2 text-sm">
                    Errores encontrados:
                  </h4>
                  <ul className="space-y-1 text-xs text-red-800">
                    {result.errors.slice(0, 5).map((error, idx) => (
                      <li key={idx}>
                        <span className="font-medium">Fila {error.row}:</span>{' '}
                        {error.message}
                      </li>
                    ))}
                    {result.errors.length > 5 && (
                      <li className="text-red-600 font-medium">
                        ...y {result.errors.length - 5} errores más
                      </li>
                    )}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Estado de error */}
          {error && !result && (
            <div className="flex items-center gap-3 p-4 bg-red-50 rounded-lg text-red-600">
              <ExclamationTriangleIcon className="w-6 h-6 flex-shrink-0" />
              <span className="text-sm">{error}</span>
            </div>
          )}

          {/* Formulario de carga */}
          {!result && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Botón de descargar plantilla */}
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="w-full px-4 py-2 text-sm font-medium text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50 transition"
              >
                📥 Descargar plantilla
              </button>

              {/* Zona de carga de archivo */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition"
              >
                <DocumentArrowUpIcon className="w-12 h-12 mx-auto text-gray-400 mb-2" />
                <p className="text-sm font-medium text-gray-700">
                  {file ? file.name : 'Arrastra o haz clic para seleccionar'}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  XLSX o CSV (máx. 10MB)
                </p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileChange}
                className="hidden"
              />

              {/* Barra de progreso */}
              {progress && (
                <div className="space-y-2">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${progress.percentage}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-600 text-center">
                    {progress.percentage}%
                  </p>
                </div>
              )}

              {/* Botones de acción */}
              <div className="flex gap-2 pt-4">
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={!file || loading}
                  className="flex-1 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                  {loading ? 'Cargando...' : 'Cargar'}
                </button>
              </div>
            </form>
          )}

          {/* Botones finales después de resultado */}
          {result && (
            <div className="flex gap-2 pt-4">
              <button
                onClick={handleClose}
                className="flex-1 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
              >
                Cerrar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
