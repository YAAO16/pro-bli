import axiosInstance from '../api/axiosConfig';

export const useApi = () => {
  const get = async <T = any>(url: string): Promise<T> => {
    const response = await axiosInstance.get(url);
    return response.data;
  };

  const post = async <T = any>(
  url: string,
  data: any,
  config?: any
): Promise<T> => {
  const response = await axiosInstance.post(url, data, {
    timeout: 120000, // timeout global para todas las peticiones POST
    ...config,
  });
  return response.data;
};

  const put = async <T = any>(url: string, data: any): Promise<T> => {
    const response = await axiosInstance.put(url, data);
    return response.data;
  };

  const deleteRequest = async <T = any>(url: string): Promise<T> => {
    const response = await axiosInstance.delete(url);
    return response.data;
  };

  return { get, post, put, delete: deleteRequest };
};