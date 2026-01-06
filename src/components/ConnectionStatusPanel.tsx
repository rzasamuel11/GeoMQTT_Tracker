import React from 'react';
import { ConnectionState } from '../types';
import { Wifi, WifiOff, RefreshCw, AlertTriangle, CheckCircle, Clock, Activity } from 'lucide-react';

interface ConnectionStatusPanelProps {
  connectionState: ConnectionState;
  connectionInfo: {
    lastConnected?: Date;
    reconnectAttempts: number;
    lastError?: string;
    nextReconnectIn?: number;
  };
  networkStatus: boolean;
  networkType: string;
  isTracking: boolean;
  isPaused: boolean;
  onManualReconnect: () => void;
}

export function ConnectionStatusPanel({
  connectionState,
  connectionInfo,
  networkStatus,
  networkType,
  isTracking,
  isPaused,
  onManualReconnect,
}: ConnectionStatusPanelProps) {
  const getStatusIcon = () => {
    switch (connectionState) {
      case 'connected':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'connecting':
        return <RefreshCw className="w-5 h-5 text-blue-600 animate-spin" />;
      case 'reconnecting':
        return <RefreshCw className="w-5 h-5 text-yellow-600 animate-spin" />;
      case 'error':
        return <AlertTriangle className="w-5 h-5 text-red-600" />;
      default:
        return <WifiOff className="w-5 h-5 text-gray-600" />;
    }
  };

  const getStatusText = () => {
    switch (connectionState) {
      case 'connected':
        return 'Conectado';
      case 'connecting':
        return 'Conectando...';
      case 'reconnecting':
        return `Reconectando (${connectionInfo.reconnectAttempts}/10)`;
      case 'error':
        return 'Error de conexión';
      default:
        return 'Desconectado';
    }
  };

  const getStatusColor = () => {
    switch (connectionState) {
      case 'connected':
        return 'bg-green-50 border-green-200';
      case 'connecting':
        return 'bg-blue-50 border-blue-200';
      case 'reconnecting':
        return 'bg-yellow-50 border-yellow-200';
      case 'error':
        return 'bg-red-50 border-red-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  const formatTime = (date?: Date) => {
    if (!date) return 'Nunca';
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 1000 / 60);
    if (minutes < 1) return 'Ahora';
    if (minutes < 60) return `Hace ${minutes} min`;
    const hours = Math.floor(minutes / 60);
    return `Hace ${hours}h`;
  };

  return (
    <div className={`rounded-lg border p-4 mb-6 ${getStatusColor()}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {getStatusIcon()}
          <h3 className="font-semibold text-slate-900">Estado de Conexión</h3>
        </div>
        <span className="text-sm font-medium text-slate-700">{getStatusText()}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
        <div className="flex items-center gap-2">
          {networkStatus ? (
            <Wifi className="w-4 h-4 text-green-600" />
          ) : (
            <WifiOff className="w-4 h-4 text-red-600" />
          )}
          <div>
            <p className="font-medium text-slate-700">Internet</p>
            <p className="text-xs text-slate-600">
              {networkStatus ? networkType : 'Sin conexión'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-slate-600" />
          <div>
            <p className="font-medium text-slate-700">Última conexión</p>
            <p className="text-xs text-slate-600">
              {formatTime(connectionInfo.lastConnected)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-slate-600" />
          <div>
            <p className="font-medium text-slate-700">Trackeo</p>
            <p className="text-xs text-slate-600">
              {isTracking ? (isPaused ? 'Pausado' : 'Activo') : 'Inactivo'}
            </p>
          </div>
        </div>
      </div>

      {connectionInfo.lastError && (
        <div className="mt-3 p-2 bg-red-100 rounded text-xs text-red-800">
          <strong>Error:</strong> {connectionInfo.lastError}
        </div>
      )}

      {connectionInfo.nextReconnectIn && connectionState === 'reconnecting' && (
        <div className="mt-3 p-2 bg-yellow-100 rounded text-xs text-yellow-800">
          <strong>Próximo intento en:</strong> {connectionInfo.nextReconnectIn}s
        </div>
      )}

      {(connectionState === 'error' || connectionState === 'disconnected') && networkStatus && (
        <div className="mt-3">
          <button
            onClick={onManualReconnect}
            className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Reconectar Manualmente
          </button>
        </div>
      )}
    </div>
  );
}