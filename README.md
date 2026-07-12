# 📚 Sistema de Gestión Bibliotecaria y Activos Fijos - UNIPUTUMAYO

Sistema web para la gestión de bibliotecas y activos fijos, desarrollado con **FastAPI** (backend) y **React + TypeScript + Vite** (frontend), siguiendo la identidad visual de la **Universidad del Putumayo (UNIPUTUMAYO)**.

---

## 🚀 Características

- **Autenticación segura** con JWT y refresh token.
- **Roles**: Administrador y Bibliotecario con permisos granulares.
- **Gestión de usuarios** (CRUD, activación/desactivación).
- **Catálogo de libros** y **activos fijos** (CRUD completo).
- **Préstamos de libros y equipos** con registro de prestatarios (identificación, nombre, correo, teléfono).
- **Recordatorios automáticos** por correo electrónico para préstamos próximos a vencer.
- **Confirmación de préstamos** vía correo electrónico.
- **Auditoría de correos** (tabla `registro_correos` para historial de envíos).
- **Plantillas de correo** personalizables (HTML).
- **Dashboard** con métricas y gráficos (Recharts).
- **Auditoría de acciones** (logs de sistema).
- **Generación de reportes en PDF**.
- **Diseño responsivo** con Tailwind CSS y colores institucionales UNIPUTUMAYO.

---

## 🛠️ Tecnologías

### Backend
- **FastAPI** – Framework web Python
- **SQLAlchemy** – ORM
- **MySQL** – Base de datos
- **JWT** – Autenticación
- **Passlib** – Hashing de contraseñas
- **Pydantic** – Validación de datos
- **Loguru** – Logging
- **Alembic** – Migraciones

### Frontend
- **React** + **TypeScript**
- **Vite** – Bundler
- **Tailwind CSS** – Estilos
- **React Router DOM** – Enrutamiento
- **Axios** – Cliente HTTP
- **Recharts** – Gráficos
- **jsPDF** – Reportes PDF
- **Heroicons** – Iconos

---

## 📦 Requisitos previos

- Python 3.10+
- Node.js 18+
- MySQL 8+
- Git

---

## ⚙️ Instalación y configuración

### 1. Clonar el repositorio

```bash
git clone https://github.com/tu-usuario/biblioteca-activos.git
cd biblioteca-activos


--------------------------------------
BACKEND
--------------------------------------
cd backend

# Crear y activar entorno virtual
python -m venv venv
source venv/bin/activate    # Linux/Mac
venv\Scripts\activate       # Windows

# Instalar dependencias
pip install -r requirements.txt

# Configurar variables de entorno
cp .env.example .env
# Editar .env con tus credenciales de base de datos y SMTP

# Crear la base de datos en MySQL
mysql -u root -p
CREATE DATABASE biblioteca_activos;
EXIT;

# Ejecutar migraciones (si usas Alembic)
alembic upgrade head

# Iniciar el servidor
uvicorn app.main:app --reload
------------------------------------------------------
FRONTEND
----------------------------------------------------
cd frontend

# Instalar dependencias
npm install

# Configurar variables de entorno
echo "VITE_API_URL=http://localhost:8000" > .env

# Iniciar servidor de desarrollo
npm run dev