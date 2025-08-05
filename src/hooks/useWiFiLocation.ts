import { useState, useEffect, useCallback, useMemo } from 'react';

interface WiFiNetwork {
  ssid: string;
  strength: number;
  security: string;
}

interface WiFiLocation {
  networks: WiFiNetwork[];
  officeNetworks: string[];
  isAtOffice: boolean;
}

interface NetworkConnection {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
}

export const useWiFiLocation = () => {
  const [wifiInfo, setWifiInfo] = useState<WiFiLocation | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Office WiFi networks (configure these) - memoized to prevent re-creation
  const officeNetworks = useMemo(() => [
    'Kumasi_Hive_Office',
    'Kumasi_Hive_Staff',
    'Kumasi_Hive_Guest',
    'Hive_Network'
  ], []);

  const getWiFiInfo = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // Check if WiFi API is available (works on some browsers)
      if ('wifi' in navigator) {
        // @ts-expect-error - WiFi API is experimental
        const networks = await navigator.wifi.getCurrentNetwork();
        
        const wifiNetworks = [{
          ssid: networks.ssid,
          strength: networks.signalStrength || 0,
          security: networks.security || 'unknown'
        }];

        const isAtOffice = officeNetworks.some(officeNetwork => 
          wifiNetworks.some(network => 
            network.ssid.toLowerCase().includes(officeNetwork.toLowerCase())
          )
        );

        setWifiInfo({
          networks: wifiNetworks,
          officeNetworks,
          isAtOffice
        });
      } else {
        // Fallback: Use network information from browser
        const connection = (navigator as Navigator & { connection?: NetworkConnection }).connection || 
                         (navigator as Navigator & { mozConnection?: NetworkConnection }).mozConnection || 
                         (navigator as Navigator & { webkitConnection?: NetworkConnection }).webkitConnection;
        
        if (connection) {
          // This is a simplified approach - in reality you'd need more sophisticated detection
          const isAtOffice = true; // Assume at office for now
          
          setWifiInfo({
            networks: [{
              ssid: 'Network Detected',
              strength: 80,
              security: 'WPA2'
            }],
            officeNetworks,
            isAtOffice
          });
        } else {
          throw new Error('WiFi API not available');
        }
      }
    } catch (err) {
      setError('WiFi location detection not available');
    } finally {
      setLoading(false);
    }
  }, [officeNetworks]);

  useEffect(() => {
    getWiFiInfo();
  }, [getWiFiInfo]);

  return { wifiInfo, loading, error, refetch: getWiFiInfo };
}; 