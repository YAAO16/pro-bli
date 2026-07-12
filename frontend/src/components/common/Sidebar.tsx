import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  BookOpenIcon,
  ComputerDesktopIcon,
  UserGroupIcon,
  KeyIcon,
  PlusCircleIcon,
  EnvelopeIcon,
} from '@heroicons/react/24/outline';

const Sidebar: React.FC = () => {
  const { isAdmin, isBibliotecario } = useAuth();

  const adminLinks = [
    { to: '/admin', label: 'Dashboard', icon: <UserGroupIcon className="w-5 h-5" /> },
    { to: '/admin/usuarios', label: 'Usuarios', icon: <UserGroupIcon className="w-5 h-5" /> },
    { to: '/admin/permisos', label: 'Permisos', icon: <KeyIcon className="w-5 h-5" /> },
    { to: '/admin/columnas', label: 'Agregar Columna', icon: <PlusCircleIcon className="w-5 h-5" /> },
  ];

  const bibliotecarioLinks = [
    { to: '/bibliotecario', label: 'Dashboard', icon: <UserGroupIcon className="w-5 h-5" /> },
    { to: '/bibliotecario/libros', label: 'Libros', icon: <BookOpenIcon className="w-5 h-5" /> },
    { to: '/bibliotecario/activos', label: 'Activos', icon: <ComputerDesktopIcon className="w-5 h-5" /> },
    { to: '/bibliotecario/prestamos-libros', label: 'Préstamos Libros', icon: <BookOpenIcon className="w-5 h-5" /> },
    { to: '/bibliotecario/prestamos-equipos', label: 'Préstamos Equipos', icon: <ComputerDesktopIcon className="w-5 h-5" /> },
    { to: '/bibliotecario/plantillas', label: 'Plantillas', icon: <EnvelopeIcon className="w-5 h-5" /> },
  ];

  const links = isAdmin ? adminLinks : isBibliotecario ? bibliotecarioLinks : [];

  return (
    <aside className="w-64 bg-[#18668F] text-white flex flex-col shadow-lg">
    <div className="p-4 border-b border-white/20 bg-white/10">
      <img 
        src="/logo-uniputumayo.png" 
        alt="UNIPUTUMAYO" 
        className="h-12 w-auto" 
        style={{ filter: 'brightness(0) invert(1)' }} // Opcional: si el logo es oscuro
      />
      <p className="text-xs text-white/70 mt-1">Sistema de Biblioteca</p>
    </div>
      <nav className="flex-1 p-4 space-y-1">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-md transition-colors ${
                isActive ? 'bg-[#F5A51D] text-white' : 'hover:bg-white/10 text-white/80 hover:text-white'
              }`
            }
          >
            {link.icon}
            <span>{link.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="p-4 border-t border-white/20 text-xs text-white/50">
        v1.0.0 | UNIPUTUMAYO
      </div>
    </aside>
  );
};

export default Sidebar;