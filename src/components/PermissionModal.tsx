import React from 'react';
import { Button } from '../components/ui/button';

interface PermissionModalProps {
  onGrant: () => void;
  onDeny: () => void;
}

export function PermissionModal({ onGrant, onDeny }: PermissionModalProps) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <div className="text-center">
          <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 mb-4">
            <svg className="h-6 w-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">
            Permiso de GPS Requerido
          </h3>
          <p className="text-slate-600 mb-6">
            Esta aplicación requiere acceso al GPS para realizar el trackeo del dispositivo.
          </p>
          <div className="flex gap-3 justify-center">
            <Button
              variant="outline"
              onClick={onDeny}
              className="px-6"
            >
              Rechazar
            </Button>
            <Button
              onClick={onGrant}
              className="px-6"
            >
              Aceptar
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}