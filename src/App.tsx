import React, { useState, useCallback, useEffect, useRef } from 'react';
import { MqttConfigForm } from './components/MqttConfigForm';
import { PermissionModal } from './components/PermissionModal';
import { StatusBadge } from './components/StatusBadge';
import { Toast } from './components/Toast';
import { GpsAccuracyIndicator } from './components/GpsAccuracyIndicator';
import { TrackingControls } from './components/TrackingControls';
import { ConnectionStatusPanel } from './components/ConnectionStatusPanel';
import { useMqtt } from './hooks/useMqtt';
import { useGeolocation } from './hooks/useGeolocation';
import { useNetworkStatus } from './hooks/useNetworkStatus';
import { MqttConfig, Coordinates } from '../types';

declare global {
  interface Window {
    mqtt: any;
  }
}

export default function App() {
  const [config, setConfig] = useState<MqttConfig | null>(null);
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'error' | 'success' | 'info' | 'warning' } | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [trackingStats, setTrackingStats] = useState({
    totalUpdates: 0,
    lastUpdate: null as Date | null,
    startTime: null as Date | null,
    pausedTime: 0,
  });
  const [isPaused, setIsPaused] = useState(false);
  
  const { 
    connectionState, 
    connectionInfo, 
    connect, 
    disconnect, 
    publishCoordinates,
    reconnect,
    manualReconnect
  } = useMqtt();
  
  const { gpsState, coordinates, accuracy, startTracking, stopTracking } = useGeolocation();
  const { isOnline, networkType } = useNetworkStatus();
  
  const publishIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const trackingPausedRef = useRef(false);

  const showToast = useCallback((message: string, type: 'error' | 'success' | 'info' | 'warning' = 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 6000);
  }, []);

  // Step 1: Handle MQTT connection request
  const handleConnectMqtt = async (mqttConfig: MqttConfig) => {
    setConfig(mqttConfig);
    
    const connected = await connect(mqttConfig);
    if (connected) {
      showToast('Conexión MQTT establecida correctamente', 'success');
    } else {
      showToast('Error al conectar con el broker MQTT. Verifique la configuración.', 'error');
      setConfig(null);
    }
  };

  // Step 2: Start GPS tracking (only after MQTT is connected)
  const handleStartTracking = () => {
    if (!config) {
      showToast('No hay configuración MQTT disponible', 'error');
      return;
    }
    
    if (connectionState !== 'connected') {
      showToast('Debe estar conectado al broker MQTT para iniciar el trackeo', 'warning');
      return;
    }
    
    if (!isOnline) {
      showToast('No hay conexión a internet. Verifique su conexión.', 'error');
      return;
    }
    
    setShowPermissionModal(true);
  };

  // Step 3: Handle GPS permission and start tracking
  const handlePermissionGranted = async () => {
    setShowPermissionModal(false);
    
    const gpsStarted = await startTracking();
    if (!gpsStarted) {
      showToast('No se pudo acceder al GPS. Por favor, verifique los permisos.', 'error');
      return;
    }

    setIsTracking(true);
    setIsPaused(false);
    trackingPausedRef.current = false;
    setTrackingStats(prev => ({
      ...prev,
      startTime: new Date(),
    }));
    showToast('Trackeo GPS iniciado', 'success');
  };

  const handlePermissionDenied = () => {
    setShowPermissionModal(false);
    showToast('El permiso de GPS es requerido para el trackeo.', 'error');
  };

  // Step 4: Stop tracking and clean up
  const handleStopTracking = () => {
    if (publishIntervalRef.current) {
      clearInterval(publishIntervalRef.current);
      publishIntervalRef.current = null;
    }
    
    stopTracking();
    setIsTracking(false);
    setIsPaused(false);
    trackingPausedRef.current = false;
    setTrackingStats({
      totalUpdates: 0,
      lastUpdate: null,
      startTime: null,
      pausedTime: 0,
    });
    showToast('Trackeo detenido', 'info');
  };

  // Step 5: Disconnect MQTT
  const handleDisconnectMqtt = () => {
    // Stop tracking first if active
    if (isTracking) {
      handleStopTracking();
    }
    
    disconnect();
    setConfig(null);
    showToast('Desconectado del broker MQTT', 'info');
  };

  // Manual reconnect
  const handleManualReconnect = async () => {
    if (!config) return;
    
    showToast('Intentando reconectar manualmente...', 'info');
    const reconnected = await manualReconnect(config);
    if (reconnected) {
      showToast('Reconexión exitosa', 'success');
      // Resume tracking if it was paused
      if (isPaused && isTracking) {
        setIsPaused(false);
        trackingPausedRef.current = false;
        showToast('Trackeo reanudado automáticamente', 'success');
      }
    } else {
      showToast('Falló la reconexión manual', 'error');
    }
  };

  // Handle network status changes
  useEffect(() => {
    if (!isOnline && isTracking && !isPaused) {
      setIsPaused(true);
      trackingPausedRef.current = true;
      showToast('Conexión a internet perdida. Trackeo pausado.', 'warning');
    } else if (isOnline && isPaused && connectionState === 'connected') {
      setIsPaused(false);
      trackingPausedRef.current = false;
      showToast('Conexión restaurada. Trackeo reanudado.', 'success');
    }
  }, [isOnline, isTracking, isPaused, connectionState]);

  // Handle MQTT connection state changes
  useEffect(() => {
    if (connectionState === 'disconnected' && isTracking && !isPaused) {
      setIsPaused(true);
      trackingPausedRef.current = true;
      showToast('Conexión MQTT perdida. Trackeo pausado.', 'warning');
    } else if (connectionState === 'connected' && isPaused && isTracking) {
      setIsPaused(false);
      trackingPausedRef.current = false;
      showToast('Conexión MQTT restaurada. Trackeo reanudado.', 'success');
    }
  }, [connectionState, isTracking, isPaused]);

  // Continuous publishing effect - only when tracking is active and not paused
  useEffect(() => {
    if (isTracking && !isPaused && connectionState === 'connected' && gpsState === 'active' && config && coordinates) {
      // Start continuous publishing interval
      publishIntervalRef.current = setInterval(() => {
        if (coordinates && !trackingPausedRef.current) {
          publishCoordinates(coordinates, config);
          setTrackingStats(prev => ({
            ...prev,
            totalUpdates: prev.totalUpdates + 1,
            lastUpdate: new Date(),
          }));
        }
      }, 3000); // Publish every 3 seconds

      // Publish immediately when starting
      publishCoordinates(coordinates, config);
      setTrackingStats(prev => ({
        ...prev,
        totalUpdates: 1,
        lastUpdate: new Date(),
      }));

      return () => {
        if (publishIntervalRef.current) {
          clearInterval(publishIntervalRef.current);
          publishIntervalRef.current = null;
        }
      };
    }
  }, [isTracking, isPaused, connectionState, gpsState, config, coordinates, publishCoordinates]);

  // Load MQTT.js from CDN
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/mqtt@4.3.7/dist/mqtt.min.js';
    script.async = true;
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, []);

  const getActiveTime = () => {
    if (!trackingStats.startTime) return '0 min';
    const minutes = Math.floor((Date.now() - trackingStats.startTime.getTime()) / 1000 / 60);
    return `${minutes} min`;
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">GeoMQTT Tracker</h1>
          <p className="text-slate-600">Trackeo GPS con reconexión automática y detección de fallos</p>
        </div>

        {/* Network Status Alert */}
        {!isOnline && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-red-800">
                  Sin conexión a internet
                </p>
                <p className="text-sm text-red-700">
                  El trackeo está pausado hasta que se restaure la conexión.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Connection Status Panel */}
        {config && (
          <ConnectionStatusPanel
            connectionState={connectionState}
            connectionInfo={connectionInfo}
            networkStatus={isOnline}
            networkType={networkType}
            isTracking={isTracking}
            isPaused={isPaused}
            onManualReconnect={handleManualReconnect}
          />
        )}

        {/* Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">Estado MQTT</span>
              <StatusBadge type="mqtt" state={connectionState} />
            </div>
            {config && (
              <p className="text-xs text-slate-500 mt-1 truncate">
                {config.host}:{config.port}
              </p>
            )}
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">Estado GPS</span>
              <StatusBadge type="gps" state={gpsState} />
            </div>
            {accuracy !== null && (
              <p className="text-xs text-slate-500 mt-1">
                Precisión: ±{accuracy.toFixed(0)}m
              </p>
            )}
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">Trackeo</span>
              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                isTracking && !isPaused
                  ? 'bg-green-100 text-green-800' 
                  : isPaused
                  ? 'bg-yellow-100 text-yellow-800'
                  : 'bg-gray-100 text-gray-800'
              }`}>
                {isTracking ? (isPaused ? 'Pausado' : 'Activo') : 'Inactivo'}
              </span>
            </div>
            {isTracking && (
              <p className="text-xs text-slate-500 mt-1">
                {trackingStats.totalUpdates} envíos
              </p>
            )}
          </div>
        </div>

        {/* Current Coordinates Display */}
        {coordinates && (
          <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 mb-8">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">
              Coordenadas Actuales
              {isTracking && !isPaused && (
                <span className="ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                  <span className="w-2 h-2 bg-green-500 rounded-full mr-1 animate-pulse"></span>
                  Enviando cada 3s
                </span>
              )}
              {isPaused && (
                <span className="ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                  <span className="w-2 h-2 bg-yellow-500 rounded-full mr-1"></span>
                  Pausado
                </span>
              )}
            </h2>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="text-sm font-medium text-slate-600">Latitud</label>
                <p className="text-2xl font-mono text-slate-900">{coordinates.lat}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-600">Longitud</label>
                <p className="text-2xl font-mono text-slate-900">{coordinates.lon}</p>
              </div>
            </div>
            
            {/* GPS Accuracy Indicator */}
            <GpsAccuracyIndicator accuracy={accuracy} />
            
            {/* Tracking Stats */}
            {trackingStats.lastUpdate && (
              <div className="mt-4 pt-4 border-t border-slate-200">
                <div className="grid grid-cols-3 gap-4 text-xs">
                  <div>
                    <span className="text-slate-500">Último envío:</span>
                    <p className="font-medium text-slate-700">{trackingStats.lastUpdate.toLocaleTimeString()}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Total envíos:</span>
                    <p className="font-medium text-slate-700">{trackingStats.totalUpdates}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Tiempo activo:</span>
                    <p className="font-medium text-slate-700">{getActiveTime()}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Configuration Form or Controls */}
        {!config ? (
          <MqttConfigForm
            onConnectMqtt={handleConnectMqtt}
            isDisabled={connectionState === 'connecting'}
          />
        ) : (
          <TrackingControls
            config={config}
            isTracking={isTracking}
            isPaused={isPaused}
            canStartTracking={connectionState === 'connected' && isOnline}
            onStartTracking={handleStartTracking}
            onStopTracking={handleStopTracking}
            onDisconnectMqtt={handleDisconnectMqtt}
            onManualReconnect={handleManualReconnect}
          />
        )}

        {/* Permission Modal */}
        {showPermissionModal && (
          <PermissionModal
            onGrant={handlePermissionGranted}
            onDeny={handlePermissionDenied}
          />
        )}

        {/* Toast Notification */}
        {toast && (
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        )}
      </div>
    </div>
  );
}