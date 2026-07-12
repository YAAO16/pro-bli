import React from 'react';
import { BulkUploadCard } from '../components/BulkUpload';
import { BulkUploadResponse } from '../services/bulkUploadService';
import { DocumentTextIcon, CubeIcon, UserGroupIcon } from '@heroicons/react/24/outline';

export const BulkUploadPage: React.FC = () => {
  const handleSuccess = (type: string) => (response: BulkUploadResponse) => {
    console.log(`${type} cargado exitosamente:`, response);
    // Aquí puedes agregar lógica adicional, como refrescar la lista o mostrar un toast
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Carga Masiva de Información
          </h1>
          <p className="text-gray-600">
            Importa múltiples registros de libros, activos fijos y usuarios usando archivos XLSX o CSV
          </p>
        </div>

        {/* Info Banner */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-8">
          <h3 className="font-semibold text-blue-900 mb-2">📋 Instrucciones</h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>✓ Descarga la plantilla para ver el formato requerido</li>
            <li>✓ Completa la plantilla con tus datos</li>
            <li>✓ Carga el archivo en formato XLSX o CSV</li>
            <li>✓ Máximo 10MB por archivo</li>
            <li>✓ Se validarán todos los datos antes de importar</li>
          </ul>
        </div>

        {/* Upload Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <BulkUploadCard
            title="Cargar Libros"
            description="Importa múltiples libros a tu catálogo de una sola vez"
            icon={<DocumentTextIcon className="w-8 h-8" />}
            uploadType="books"
            onSuccess={handleSuccess('Libros')}
          />
          <BulkUploadCard
            title="Cargar Activos Fijos"
            description="Importa equipos y activos fijos de manera masiva"
            icon={<CubeIcon className="w-8 h-8" />}
            uploadType="assets"
            onSuccess={handleSuccess('Activos')}
          />
          <BulkUploadCard
            title="Cargar Usuarios"
            description="Importa usuarios del sistema en bloque"
            icon={<UserGroupIcon className="w-8 h-8" />}
            uploadType="users"
            onSuccess={handleSuccess('Usuarios')}
          />
        </div>

        {/* Format Info */}
        <div className="mt-8 bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">ℹ️ Formatos Soportados</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h3 className="font-medium text-gray-700 mb-2">XLSX</h3>
              <p className="text-sm text-gray-600">
                Formato Excel moderno. Recomendado para mejor compatibilidad y características avanzadas.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-gray-700 mb-2">CSV</h3>
              <p className="text-sm text-gray-600">
                Formato de texto separado por comas. Compatible con cualquier herramienta de hoja de cálculo.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
