import { useState, useCallback, useRef } from 'react';
import { MqttConfig, Coordinates, ConnectionState } from '../types';

interface ConnectionInfo {
  lastConnected?: Date;
  reconnectAttempts: number;
  lastError?: string;
  nextReconnectIn?: number;
}

export function useMqtt() {
  const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
  const [connectionInfo, setConnectionInfo] = useState<ConnectionInfo>({
    reconnectAttempts: 0,
  });
  
  const clientRef = useRef<any>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const configRef = useRef<MqttConfig | null>(null);

  const connect = useCallback(async (config: MqttConfig): Promise<boolean> => {
    if (!window.mqtt) {
      console.error('MQTT library not loaded');
      return false;
    }

    // Store config for reconnection
    configRef.current = config;

    // Clean up existing connection
    if (clientRef.current) {
      try {
        clientRef.current.end();
      } catch (error) {
        console.error('Error ending existing connection:', error);
      }
    }

    setConnectionState('connecting');
    setConnectionInfo(prev => ({
      ...prev,
      lastError: undefined,
      nextReconnectIn: undefined,
    }));
    
    try {
      const wsUrl = `wss://${config.host}:${config.port}/mqtt`;
      const options = {
        username: config.username,
        password: config.password,
        protocolVersion: 4,
        keepalive: 60,
        clean: true,
        reconnectPeriod: 0, // Disable auto-reconnect, we'll handle it manually
        connectTimeout: 10000,
      };

      clientRef.current = window.mqtt.connect(wsUrl, options);

      return new Promise((resolve) => {
        clientRef.current.on('connect', () => {
          console.log('MQTT Connected');
          setConnectionState('connected');
          setConnectionInfo(prev => ({
            ...prev,
            lastConnected: new Date(),
            reconnectAttempts: 0,
            lastError: undefined,
            nextReconnectIn: undefined,
          }));
          
          // Clear any existing reconnection timers
          if (reconnectTimeoutRef.current) {
            clearTimeout(reconnectTimeoutRef.current);
            reconnectTimeoutRef.current = null;
          }
          if (countdownIntervalRef.current) {
            clearInterval(countdownIntervalRef.current);
            countdownIntervalRef.current = null;
          }
          
          resolve(true);
        });

        clientRef.current.on('error', (err: any) => {
          console.error('MQTT Error:', err);
          const errorMessage = err.message || 'Error de conexión desconocido';
          setConnectionState('error');
          setConnectionInfo(prev => ({
            ...prev,
            lastError: errorMessage,
          }));
          
          if (clientRef.current) {
            clientRef.current.end();
          }
          resolve(false);
        });

        clientRef.current.on('close', () => {
          console.log('MQTT Connection closed');
          if (connectionState === 'connected') {
            setConnectionState('disconnected');
            // Attempt reconnection with exponential backoff
            attemptReconnect();
          }
        });

        clientRef.current.on('offline', () => {
          console.log('MQTT Client offline');
          setConnectionState('disconnected');
        });

        // Handle connection timeout
        setTimeout(() => {
          if (connectionState === 'connecting') {
            setConnectionState('error');
            setConnectionInfo(prev => ({
              ...prev,
              lastError: 'Tiempo de conexión agotado',
            }));
            resolve(false);
          }
        }, 15000);
      });
    } catch (error) {
      console.error('Connection error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      setConnectionState('error');
      setConnectionInfo(prev => ({
        ...prev,
        lastError: errorMessage,
      }));
      return false;
    }
  }, [connectionState]);

  const attemptReconnect = useCallback(() => {
    if (!configRef.current) return;

    const maxAttempts = 10;
    if (connectionInfo.reconnectAttempts >= maxAttempts) {
      console.log('Max reconnection attempts reached');
      setConnectionState('error');
      setConnectionInfo(prev => ({
        ...prev,
        lastError: 'Número máximo de intentos de reconexión alcanzado',
        nextReconnectIn: undefined,
      }));
      return;
    }

    const delay = Math.min(1000 * Math.pow(2, connectionInfo.reconnectAttempts), 30000);
    
    setConnectionInfo(prev => ({
      ...prev,
      reconnectAttempts: prev.reconnectAttempts + 1,
      nextReconnectIn: Math.floor(delay / 1000),
    }));

    setConnectionState('reconnecting');

    // Start countdown
    let countdown = Math.floor(delay / 1000);
    countdownIntervalRef.current = setInterval(() => {
      countdown--;
      setConnectionInfo(prev => ({
        ...prev,
        nextReconnectIn: countdown,
      }));
      
      if (countdown <= 0) {
        if (countdownIntervalRef.current) {
          clearInterval(countdownIntervalRef.current);
          countdownIntervalRef.current = null;
        }
      }
    }, 1000);

    reconnectTimeoutRef.current = setTimeout(() => {
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
      
      console.log(`Attempting reconnection (attempt ${connectionInfo.reconnectAttempts + 1})`);
      connect(configRef.current!);
    }, delay);
  }, [connectionInfo.reconnectAttempts, connect]);

  const manualReconnect = useCallback(async (config: MqttConfig): Promise<boolean> => {
    // Clear any existing reconnection timers
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }

    // Reset connection info
    setConnectionInfo({
      reconnectAttempts: 0,
      lastError: undefined,
      nextReconnectIn: undefined,
    });

    return connect(config);
  }, [connect]);

  const disconnect = useCallback(() => {
    // Clear all timers
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }

    if (clientRef.current) {
      try {
        clientRef.current.end();
      } catch (error) {
        console.error('Error disconnecting:', error);
      }
      clientRef.current = null;
    }

    setConnectionState('disconnected');
    setConnectionInfo({
      reconnectAttempts: 0,
      lastError: undefined,
      nextReconnectIn: undefined,
    });
    configRef.current = null;
  }, []);

  const publishCoordinates = useCallback((coordinates: Coordinates, config: MqttConfig) => {
    if (!clientRef.current || connectionState !== 'connected') {
      console.warn('Cannot publish: MQTT not connected');
      return;
    }

    try {
      // Publish latitude
      clientRef.current.publish(config.latTopic, coordinates.lat, { qos: 1 }, (err: any) => {
        if (err) {
          console.error('Error publishing latitude:', err);
        } else {
          console.log(`Published latitude: ${coordinates.lat} to ${config.latTopic}`);
        }
      });

      // Publish longitude
      clientRef.current.publish(config.lonTopic, coordinates.lon, { qos: 1 }, (err: any) => {
        if (err) {
          console.error('Error publishing longitude:', err);
        } else {
          console.log(`Published longitude: ${coordinates.lon} to ${config.lonTopic}`);
        }
      });
    } catch (error) {
      console.error('Publish error:', error);
    }
  }, [connectionState]);

  // Cleanup on unmount
  const cleanup = useCallback(() => {
    disconnect();
  }, [disconnect]);

  return {
    connectionState,
    connectionInfo,
    connect,
    disconnect,
    publishCoordinates,
    manualReconnect,
    cleanup,
  };
}