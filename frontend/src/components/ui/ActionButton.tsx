import React from 'react';
import { PencilIcon, TrashIcon, EyeIcon } from '@heroicons/react/24/outline';

type ActionType = 'edit' | 'delete' | 'view';

interface ActionButtonProps {
  type: ActionType;
  onClick: () => void;
  className?: string;
}

const iconMap = {
  edit: PencilIcon,
  delete: TrashIcon,
  view: EyeIcon,
};

const colorMap = {
  edit: 'text-[#18668F] hover:text-[#0D4A6B]',
  delete: 'text-red-600 hover:text-red-800',
  view: 'text-gray-600 hover:text-gray-800',
};

const ActionButton: React.FC<ActionButtonProps> = ({ type, onClick, className = '' }) => {
  const Icon = iconMap[type];
  return (
    <button
      type="button"
      onClick={onClick}
      className={`p-1 rounded-md hover:bg-gray-100 transition-colors ${colorMap[type]} ${className}`}
      title={type.charAt(0).toUpperCase() + type.slice(1)}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
};

export default ActionButton;