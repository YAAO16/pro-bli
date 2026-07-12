import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { UserCircleIcon, ArrowRightOnRectangleIcon } from '@heroicons/react/24/outline';

const Header: React.FC = () => {
  const { user, logout } = useAuth();

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-3 flex justify-between items-center">
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-heading text-[#18668F]">
          Sistema de Gestión Bibliotecaria
        </h1>
      </div>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 text-sm">
          <UserCircleIcon className="w-6 h-6 text-[#18668F]" />
          <span className="font-medium">{user?.nombre}</span>
          <span className="text-gray-400">|</span>
          <span className="text-gray-500 capitalize">{user?.rol}</span>
        </div>
        <button
          onClick={logout}
          className="flex items-center gap-1 text-sm text-red-600 hover:text-red-800 transition-colors"
        >
          <ArrowRightOnRectangleIcon className="w-5 h-5" />
          Salir
        </button>
      </div>
    </header>
  );
};

export default Header;