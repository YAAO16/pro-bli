import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';  // ✅ Ruta corregida
import Layout from '../components/common/Layout';  // ✅ Importar Layout
import Login from '../components/auth/Login';
import AdminDashboard from '../pages/AdminDashboard';
import BibliotecarioDashboard from '../pages/BibliotecarioDashboard';
// Admin imports
import UsuariosList from '../components/admin/Usuarios/UsuariosList';
import PermisosManager from '../components/admin/Permisos/PermisosManager';
import AddColumn from '../components/admin/AdminColumns/AddColumn';
// Bibliotecario imports
import LibrosList from '../components/bibliotecario/Libros/LibrosList';
import ActivosList from '../components/bibliotecario/Activos/ActivosList';
import PrestamosLibrosList from '../components/bibliotecario/PrestamosLibros/PrestamosLibrosList';
import PrestamosEquiposList from '../components/bibliotecario/PrestamosEquipos/PrestamosEquiposList';
import PlantillasList from '../components/bibliotecario/PlantillasCorreo/PlantillasList';
import NotFound from '../pages/NotFound';

const AppRoutes: React.FC = () => {
  const { isAuthenticated, loading, isAdmin, isBibliotecario } = useAuth();

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Cargando...</div>;
  }

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<Layout />}>
        {isAuthenticated ? (
          <>
            {isAdmin && (
              <>
                <Route index element={<Navigate to="/admin" />} />
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin/usuarios" element={<UsuariosList />} />
                <Route path="/admin/permisos" element={<PermisosManager />} />
                <Route path="/admin/columnas" element={<AddColumn />} />
              </>
            )}
            {isBibliotecario && (
              <>
                <Route index element={<Navigate to="/bibliotecario" />} />
                <Route path="/bibliotecario" element={<BibliotecarioDashboard />} />
                <Route path="/bibliotecario/libros" element={<LibrosList />} />
                <Route path="/bibliotecario/activos" element={<ActivosList />} />
                <Route path="/bibliotecario/prestamos-libros" element={<PrestamosLibrosList />} />
                <Route path="/bibliotecario/prestamos-equipos" element={<PrestamosEquiposList />} />
                <Route path="/bibliotecario/plantillas" element={<PlantillasList />} />
              </>
            )}
          </>
        ) : (
          <Route path="*" element={<Navigate to="/login" />} />
        )}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
};

export default AppRoutes;