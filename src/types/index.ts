export interface MqttConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  latTopic: string;
  lonTopic: string;
}

export interface Coordinates {
  lat: string;
  lon: string;
}

export type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'reconnecting' | 'error';
export type GpsState = 'denied' | 'requesting' | 'active' | 'error';