export interface Usuario {
  id: number;
  nombre: string;
  usuario: string;
  rol: 'administrador' | 'bibliotecario';
  activo: boolean;
  fecha_creacion?: string;
  ultimo_acceso?: string | null;
}

export interface Libro {
  id: number;
  codigo: string;
  titulo: string;
  autor: string | null;
  ubicacion: string | null;
  observacion: string | null;
}

export interface ActivoFijo {
  id: number;
  placa: string;
  codigo: string | null;
  nombre_activo: string;
  fecha_ingreso: string;
  fecha_adquisicion: string;
  tipo_ingreso: string | null;
  estado: string;
  valor_adquisicion: number;
  depreciacion_acumulada: number;
  vida_util_meses: number;
}

export interface PrestamoLibro {
  id: number;
  identificacion: string;
  nombre_completo: string;
  correo_electronico: string;
  telefono: string;
  libro_id: number;
  libro_titulo?: string; // <-- Agregar
  fecha_prestamo: string;
  fecha_devolucion_esperada: string;
  fecha_devolucion_real: string | null;
  estado: 'prestado' | 'devuelto' | 'vencido' | 'extraviado';
  observaciones: string | null;
  registrado_por: string;
}

export interface Prestamo {
  id: number;
  identificacion: string;
  nombre_completo: string;
  correo_electronico: string;
  telefono: string;
  libro_id: number;
  libro_titulo?: string;  // <--- Importante para mostrar título en reportes
  fecha_prestamo: string;
  fecha_devolucion_esperada: string;
  fecha_devolucion_real: string | null;
  estado: 'prestado' | 'devuelto' | 'vencido' | 'extraviado';
  observaciones: string | null;
  registrado_por: string;
}

export interface PrestamoEquipo {
  id: number;
  identificacion: string;
  nombre_completo: string;
  correo_electronico: string;
  telefono: string;
  activo_id: number;
  activo_nombre?: string;
  activo_placa?: string;
  fecha_prestamo: string;
  fecha_devolucion_esperada: string;
  fecha_devolucion_real: string | null;
  estado: 'prestado' | 'devuelto' | 'vencido' | 'en_mantenimiento';
  observaciones: string | null;
  registrado_por: string;
}

export interface PlantillaCorreo {
  id: number;
  nombre: string;
  asunto: string;
  cuerpo: string;
  imagen_pie_pagina: string | null;
  activo: boolean;
  fecha_creacion: string;
  fecha_actualizacion: string;
}

// src/types/index.ts
export interface Permiso {
  id: number;
  usuario_id: number;
  permiso: string;
  activo: boolean;
}

export const PERMISOS_DISPONIBLES = [
  'crear_libro',
  'editar_libro',
  'eliminar_libro',
  'crear_activo',
  'editar_activo',
  'eliminar_activo',
  'crear_prestamo_libro',
  'editar_prestamo_libro',
  'eliminar_prestamo_libro',
  'crear_prestamo_equipo',
  'editar_prestamo_equipo',
  'eliminar_prestamo_equipo',
  'crear_plantilla',
  'editar_plantilla',
  'eliminar_plantilla',
];
