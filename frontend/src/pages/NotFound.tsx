import React from 'react';
import { Link } from 'react-router-dom';

const NotFound: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh]">
      <h1 className="text-6xl font-bold text-[#18668F]">404</h1>
      <p className="text-xl text-gray-600 mt-4">Página no encontrada</p>
      <Link to="/" className="mt-6 text-[#F5A51D] hover:underline">
        Volver al inicio
      </Link>
    </div>
  );
};

export default NotFound;