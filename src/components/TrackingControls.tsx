import React from 'react';
import { Button } from '../components/ui/button';
import { MqttConfig } from '../types';
import { Wifi, WifiOff, Play, Square, RefreshCw, AlertTriangle } from 'lucide-react';

interface TrackingControlsProps {
  config: MqttConfig;
  isTracking: boolean;
  isPaused: boolean;
  canStartTracking: boolean;
  onStartTracking: () => void;
  onStopTracking: () => void;
  onDisconnectMqtt: () => void;
  onManualReconnect: () => void;
}

export function TrackingControls({
  config,
  isTracking,
  isPaused,
  canStartTracking,
  onStartTracking,
  onStopTracking,
  onDisconnectMqtt,
  onManualReconnect,
}: TrackingControlsProps) {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
      <h3 className="text-lg font-semibold text-slate-900 mb-4">Panel de Control</h3>
      
      {/* Connection Info */}
      <div className="mb-6 p-4 bg-slate-50 rounded-lg">
        <div className="flex items-center gap-2 mb-2">
          <Wifi className="w-4 h-4 text-green-600" />
          <span className="text-sm font-medium text-slate-700">Conectado a:</span>
        </div>
        <p className="text-xs text-slate-600 font-mono">{config.host}:{config.port}</p>
        <div className="mt-2 space-y-1">
          <p className="text-xs text-slate-600">
            <span className="font-medium">Topic Latitud:</span> {config.latTopic}
          </p>
          <p className="text-xs text-slate-600">
            <span className="font-medium">Topic Longitud:</span> {config.lonTopic}
          </p>
        </div>
      </div>

      {/* Control Buttons */}
      <div className="space-y-3">
        {!isTracking ? (
          <Button
            onClick={onStartTracking}
            disabled={!canStartTracking}
            className="w-full"
            variant="default"
          >
            <Play className="w-4 h-4 mr-2" />
            Iniciar Trackeo GPS
          </Button>
        ) : (
          <Button
            onClick={onStopTracking}
            className="w-full"
            variant="destructive"
          >
            <Square className="w-4 h-4 mr-2" />
            {isPaused ? 'Cancelar Trackeo' : 'Detener Trackeo'}
          </Button>
        )}
        
        <Button
          onClick={onManualReconnect}
          variant="outline"
          className="w-full"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Reconectar MQTT
        </Button>
        
        <Button
          onClick={onDisconnectMqtt}
          variant="outline"
          className="w-full"
        >
          <WifiOff className="w-4 h-4 mr-2" />
          Desconectar MQTT
        </Button>
      </div>

      {/* Status Messages */}
      {!canStartTracking && !isTracking && (
        <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-yellow-600 mt-0.5" />
            <div>
              <p className="text-xs text-yellow-800 font-medium">No se puede iniciar el trackeo</p>
              <p className="text-xs text-yellow-700 mt-1">
                Verifique que esté conectado al broker MQTT y tenga conexión a internet.
              </p>
            </div>
          </div>
        </div>
      )}

      {isPaused && (
        <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-yellow-600 mt-0.5" />
            <div>
              <p className="text-xs text-yellow-800 font-medium">Trackeo pausado</p>
              <p className="text-xs text-yellow-700 mt-1">
                El trackeo se reanudará automáticamente cuando se restaure la conexión.
              </p>
            </div>
          </div>
        </div>
      )}

      {isTracking && !isPaused && (
        <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
          <p className="text-xs text-green-800">
            ✅ Trackeo activo. Las coordenadas se publican cada 3 segundos.
          </p>
        </div>
      )}
    </div>
  );
}