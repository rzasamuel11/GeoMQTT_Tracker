import React from 'react';
import { MapPin, AlertTriangle, CheckCircle } from 'lucide-react';

interface GpsAccuracyIndicatorProps {
  accuracy: number | null;
}

export function GpsAccuracyIndicator({ accuracy }: GpsAccuracyIndicatorProps) {
  if (accuracy === null) {
    return (
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <MapPin className="w-4 h-4" />
        <span>Esperando señal GPS...</span>
      </div>
    );
  }

  const getAccuracyLevel = () => {
    if (accuracy <= 5) return { level: 'excelente', color: 'text-green-600', bg: 'bg-green-100', icon: CheckCircle };
    if (accuracy <= 10) return { level: 'buena', color: 'text-blue-600', bg: 'bg-blue-100', icon: CheckCircle };
    if (accuracy <= 20) return { level: 'regular', color: 'text-yellow-600', bg: 'bg-yellow-100', icon: AlertTriangle };
    return { level: 'pobre', color: 'text-red-600', bg: 'bg-red-100', icon: AlertTriangle };
  };

  const accuracyInfo = getAccuracyLevel();
  const Icon = accuracyInfo.icon;

  return (
    <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50">
      <div className="flex items-center gap-3">
        <Icon className={`w-5 h-5 ${accuracyInfo.color}`} />
        <div>
          <span className="text-sm font-medium text-slate-700">Precisión GPS:</span>
          <span className={`ml-2 text-sm font-semibold ${accuracyInfo.color}`}>
            ±{accuracy.toFixed(1)}m
          </span>
        </div>
      </div>
      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${accuracyInfo.bg} ${accuracyInfo.color}`}>
        {accuracyInfo.level}
      </span>
    </div>
  );
}