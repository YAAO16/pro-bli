import React, { useState } from 'react';
import { DocumentArrowUpIcon } from '@heroicons/react/24/outline';
import { BulkUploadModal } from './BulkUploadModal';
import { BulkUploadResponse } from '../../services/bulkUploadService';

interface BulkUploadCardProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  uploadType: 'books' | 'assets' | 'users';
  onSuccess?: (response: BulkUploadResponse) => void;
}

export const BulkUploadCard: React.FC<BulkUploadCardProps> = ({
  title,
  description,
  icon,
  uploadType,
  onSuccess,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleSuccess = (response: BulkUploadResponse) => {
    if (onSuccess) {
      onSuccess(response);
    }
  };

  return (
    <>
      <div className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-lg transition">
        <div className="flex items-start gap-4">
          <div className="text-blue-600">
            {icon || <DocumentArrowUpIcon className="w-8 h-8" />}
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-1">{title}</h3>
            <p className="text-sm text-gray-600 mb-4">{description}</p>
            <button
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm font-medium"
            >
              <DocumentArrowUpIcon className="w-4 h-4" />
              Cargar archivo
            </button>
          </div>
        </div>
      </div>

      <BulkUploadModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={title}
        uploadType={uploadType}
        onSuccess={handleSuccess}
      />
    </>
  );
};
