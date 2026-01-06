import React, { useState } from 'react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { MqttConfig } from '../types';

interface MqttConfigFormProps {
  onConnectMqtt: (config: MqttConfig) => void;
  isDisabled: boolean;
}

export function MqttConfigForm({ onConnectMqtt, isDisabled }: MqttConfigFormProps) {
  const [formData, setFormData] = useState<MqttConfig>({
    host: '',
    port: 8883,
    username: '',
    password: '',
    latTopic: 'gps/lat',
    lonTopic: 'gps/lon'
  });

  const [errors, setErrors] = useState<Partial<Record<keyof MqttConfig, string>>>({});

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof MqttConfig, string>> = {};

    if (!formData.host.trim()) {
      newErrors.host = 'El host es requerido';
    } else if (!/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(formData.host) && 
               !/^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/.test(formData.host)) {
      newErrors.host = 'Ingrese un dominio o IP válido';
    }

    if (!formData.port || formData.port < 1 || formData.port > 65535) {
      newErrors.port = 'El puerto debe estar entre 1 y 65535';
    }

    if (!formData.username.trim()) {
      newErrors.username = 'El usuario es requerido';
    }

    if (!formData.password.trim()) {
      newErrors.password = 'La contraseña es requerida';
    }

    if (!formData.latTopic.trim()) {
      newErrors.latTopic = 'El topic de latitud es requerido';
    }

    if (!formData.lonTopic.trim()) {
      newErrors.lonTopic = 'El topic de longitud es requerido';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      onConnectMqtt(formData);
    }
  };

  const handleInputChange = (field: keyof MqttConfig, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
      <h2 className="text-xl font-semibold text-slate-900 mb-6">Configuración MQTT</h2>
      
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="host">Host</Label>
            <Input
              id="host"
              type="text"
              value={formData.host}
              onChange={(e) => handleInputChange('host', e.target.value)}
              placeholder="broker.example.com"
              className={errors.host ? 'border-red-500' : ''}
            />
            {errors.host && <p className="text-sm text-red-600 mt-1">{errors.host}</p>}
          </div>
          
          <div>
            <Label htmlFor="port">Puerto</Label>
            <Input
              id="port"
              type="number"
              value={formData.port}
              onChange={(e) => handleInputChange('port', parseInt(e.target.value) || 8883)}
              className={errors.port ? 'border-red-500' : ''}
            />
            {errors.port && <p className="text-sm text-red-600 mt-1">{errors.port}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="username">Usuario</Label>
            <Input
              id="username"
              type="text"
              value={formData.username}
              onChange={(e) => handleInputChange('username', e.target.value)}
              className={errors.username ? 'border-red-500' : ''}
            />
            {errors.username && <p className="text-sm text-red-600 mt-1">{errors.username}</p>}
          </div>
          
          <div>
            <Label htmlFor="password">Contraseña</Label>
            <Input
              id="password"
              type="password"
              value={formData.password}
              onChange={(e) => handleInputChange('password', e.target.value)}
              className={errors.password ? 'border-red-500' : ''}
            />
            {errors.password && <p className="text-sm text-red-600 mt-1">{errors.password}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="latTopic">Topic Latitud</Label>
            <Input
              id="latTopic"
              type="text"
              value={formData.latTopic}
              onChange={(e) => handleInputChange('latTopic', e.target.value)}
              className={errors.latTopic ? 'border-red-500' : ''}
            />
            {errors.latTopic && <p className="text-sm text-red-600 mt-1">{errors.latTopic}</p>}
          </div>
          
          <div>
            <Label htmlFor="lonTopic">Topic Longitud</Label>
            <Input
              id="lonTopic"
              type="text"
              value={formData.lonTopic}
              onChange={(e) => handleInputChange('lonTopic', e.target.value)}
              className={errors.lonTopic ? 'border-red-500' : ''}
            />
            {errors.lonTopic && <p className="text-sm text-red-600 mt-1">{errors.lonTopic}</p>}
          </div>
        </div>
      </div>

      <Button
        type="submit"
        className="w-full mt-6"
        disabled={isDisabled}
      >
        {isDisabled ? 'Conectando...' : 'Conectar al Broker MQTT'}
      </Button>
    </form>
  );
}