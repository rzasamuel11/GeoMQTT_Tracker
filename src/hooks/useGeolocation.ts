import { useState, useCallback, useRef } from 'react';
import { Coordinates, GpsState } from '../types';

export function useGeolocation() {
  const [gpsState, setGpsState] = useState<GpsState>('denied');
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const watchIdRef = useRef<number | null>(null);

  const startTracking = useCallback(async (): Promise<boolean> => {
    if (!navigator.geolocation) {
      setGpsState('error');
      return false;
    }

    setGpsState('requesting');

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        // Success
        (position) => {
          setGpsState('active');
          updateCoordinates(position);
          
          // Start watching for position changes with high frequency
          watchIdRef.current = navigator.geolocation.watchPosition(
            (pos) => updateCoordinates(pos),
            (error) => {
              console.error('GPS watch error:', error);
              handleGpsError(error);
              resolve(false);
            },
            {
              enableHighAccuracy: true,
              timeout: 10000,
              maximumAge: 1000, // Get fresh position every second
            }
          );
          
          resolve(true);
        },
        // Error
        (error) => {
          console.error('GPS permission error:', error);
          handleGpsError(error);
          resolve(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );
    });
  }, []);

  const handleGpsError = useCallback((error: GeolocationPositionError) => {
    switch (error.code) {
      case error.PERMISSION_DENIED:
        setGpsState('denied');
        break;
      case error.POSITION_UNAVAILABLE:
        setGpsState('error');
        break;
      case error.TIMEOUT:
        setGpsState('error');
        break;
      default:
        setGpsState('error');
        break;
    }
  }, []);

  const updateCoordinates = useCallback((position: GeolocationPosition) => {
    const coords: Coordinates = {
      lat: position.coords.latitude.toFixed(6),
      lon: position.coords.longitude.toFixed(6),
    };
    setCoordinates(coords);
    setAccuracy(position.coords.accuracy);
    console.log('GPS Update:', coords, 'Accuracy:', position.coords.accuracy);
  }, []);

  const stopTracking = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setCoordinates(null);
    setAccuracy(null);
    setGpsState('denied');
  }, []);

  return {
    gpsState,
    coordinates,
    accuracy,
    startTracking,
    stopTracking,
  };
}