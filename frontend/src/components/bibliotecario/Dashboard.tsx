import React from 'react';

const BibliotecarioDashboard: React.FC = () => {
  return (
    <div>
      <h1 className="text-2xl font-bold text-[#18668F] mb-6">Panel Bibliotecario</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="font-semibold text-lg">Libros</h3>
          <p className="text-gray-600">Gestionar catálogo de libros</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="font-semibold text-lg">Activos Fijos</h3>
          <p className="text-gray-600">Gestionar equipos y activos</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="font-semibold text-lg">Préstamos</h3>
          <p className="text-gray-600">Registrar y gestionar préstamos</p>
        </div>
      </div>
    </div>
  );
};

export default BibliotecarioDashboard;