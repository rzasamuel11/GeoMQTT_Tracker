import React from 'react';
import { ConnectionState, GpsState } from '../types';

interface StatusBadgeProps {
  type: 'mqtt' | 'gps';
  state: ConnectionState | GpsState;
}

export function StatusBadge({ type, state }: StatusBadgeProps) {
  const getStatusConfig = () => {
    if (type === 'mqtt') {
      switch (state) {
        case 'connected':
          return { color: 'bg-green-100 text-green-800', text: 'Conectado', icon: '🟢' };
        case 'connecting':
          return { color: 'bg-yellow-100 text-yellow-800', text: 'Conectando', icon: '🟡' };
        case 'error':
          return { color: 'bg-red-100 text-red-800', text: 'Error', icon: '🔴' };
        default:
          return { color: 'bg-gray-100 text-gray-800', text: 'Desconectado', icon: '🔴' };
      }
    } else {
      switch (state) {
        case 'active':
          return { color: 'bg-green-100 text-green-800', text: 'Activo', icon: '🟢' };
        case 'requesting':
          return { color: 'bg-yellow-100 text-yellow-800', text: 'Solicitando', icon: '🟡' };
        case 'error':
          return { color: 'bg-red-100 text-red-800', text: 'Error', icon: '🔴' };
        default:
          return { color: 'bg-red-100 text-red-800', text: 'Denegado', icon: '🚫' };
      }
    }
  };

  const config = getStatusConfig();

  return (
    <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${config.color}`}>
      <span className="mr-2">{config.icon}</span>
      {config.text}
    </div>
  );
}