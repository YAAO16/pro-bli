import React from 'react';
import Badge from './Badge';

interface StatusBadgeProps {
  status: string;
}

const statusMap: Record<string, { variant: 'success' | 'warning' | 'danger' | 'info' | 'secondary', label: string }> = {
  activo: { variant: 'success', label: 'Activo' },
  inactivo: { variant: 'danger', label: 'Inactivo' },
  prestado: { variant: 'info', label: 'Prestado' },
  devuelto: { variant: 'success', label: 'Devuelto' },
  vencido: { variant: 'danger', label: 'Vencido' },
  extraviado: { variant: 'warning', label: 'Extraviado' },
  en_mantenimiento: { variant: 'warning', label: 'En Mantenimiento' },
  baja: { variant: 'danger', label: 'Baja' },
  'en mantenimiento': { variant: 'warning', label: 'En Mantenimiento' },
};

const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const normalized = status.toLowerCase();
  const config = statusMap[normalized] || { variant: 'secondary', label: status };
  return <Badge variant={config.variant}>{config.label}</Badge>;
};

export default StatusBadge;