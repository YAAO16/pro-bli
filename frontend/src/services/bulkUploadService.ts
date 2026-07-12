import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export interface BulkUploadResponse {
  success: boolean;
  total_records: number;
  successful: number;
  failed: number;
  errors: Array<{
    row: number;
    field: string;
    message: string;
  }>;
  message: string;
}

export interface BulkUploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

export class BulkUploadService {
  /**
   * Carga masiva de libros desde archivo XLSX/CSV
   */
  static async uploadBooks(
    file: File,
    onProgress?: (progress: BulkUploadProgress) => void
  ): Promise<BulkUploadResponse> {
    const formData = new FormData();
    formData.append('file', file);

    return this.sendFile(`${API_URL}/api/bulk/books/upload`, formData, onProgress);
  }

  /**
   * Carga masiva de activos fijos desde archivo XLSX/CSV
   */
  static async uploadAssets(
    file: File,
    onProgress?: (progress: BulkUploadProgress) => void
  ): Promise<BulkUploadResponse> {
    const formData = new FormData();
    formData.append('file', file);

    return this.sendFile(`${API_URL}/api/bulk/assets/upload`, formData, onProgress);
  }

  /**
   * Carga masiva de usuarios desde archivo XLSX/CSV
   */
  static async uploadUsers(
    file: File,
    onProgress?: (progress: BulkUploadProgress) => void
  ): Promise<BulkUploadResponse> {
    const formData = new FormData();
    formData.append('file', file);

    return this.sendFile(`${API_URL}/api/bulk/users/upload`, formData, onProgress);
  }

  /**
   * Obtiene plantilla de ejemplo para libros
   */
  static async downloadBooksTemplate(): Promise<Blob> {
    return this.downloadTemplate(`${API_URL}/api/bulk/books/template`);
  }

  /**
   * Obtiene plantilla de ejemplo para activos
   */
  static async downloadAssetsTemplate(): Promise<Blob> {
    return this.downloadTemplate(`${API_URL}/api/bulk/assets/template`);
  }

  /**
   * Obtiene plantilla de ejemplo para usuarios
   */
  static async downloadUsersTemplate(): Promise<Blob> {
    return this.downloadTemplate(`${API_URL}/api/bulk/users/template`);
  }

  /**
   * Método privado para enviar archivos
   */
  private static async sendFile(
    url: string,
    formData: FormData,
    onProgress?: (progress: BulkUploadProgress) => void
  ): Promise<BulkUploadResponse> {
    try {
      const response = await axios.post<BulkUploadResponse>(url, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          if (onProgress && progressEvent.total) {
            const percentage = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            );
            onProgress({
              loaded: progressEvent.loaded,
              total: progressEvent.total,
              percentage,
            });
          }
        },
      });

      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(
          error.response.data?.message || 'Error al cargar el archivo'
        );
      }
      throw error;
    }
  }

  /**
   * Método privado para descargar plantillas
   */
  private static async downloadTemplate(url: string): Promise<Blob> {
    const response = await axios.get(url, {
      responseType: 'blob',
    });
    return response.data;
  }

  /**
   * Valida que el archivo sea XLSX o CSV
   */
  static validateFileFormat(file: File): boolean {
    const validMimeTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv',
    ];
    const validExtensions = ['xlsx', 'xls', 'csv'];

    const extension = file.name.split('.').pop()?.toLowerCase();
    return (
      validMimeTypes.includes(file.type) || 
      (extension ? validExtensions.includes(extension) : false)
    );
  }

  /**
   * Valida el tamaño del archivo (máximo 10MB)
   */
  static validateFileSize(file: File, maxSizeMB: number = 10): boolean {
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    return file.size <= maxSizeBytes;
  }
}
