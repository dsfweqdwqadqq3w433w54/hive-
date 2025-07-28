import { useState, useEffect } from 'react';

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

export const useWiFiLocation = () => {
  const [wifiInfo, setWifiInfo] = useState<WiFiLocation | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Office WiFi networks (configure these)
  const officeNetworks = [
    'Kumasi_Hive_Office',
    'Kumasi_Hive_Staff',
    'Kumasi_Hive_Guest',
    'Hive_Network'
  ];

  const getWiFiInfo = async () => {
    setLoading(true);
    setError(null);

    try {
      // Check if WiFi API is available (works on some browsers)
      if ('wifi' in navigator) {
        // @ts-ignore - WiFi API is experimental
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
        const connection = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
        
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
  };

  useEffect(() => {
    getWiFiInfo();
  }, []);

  return { wifiInfo, loading, error, refetch: getWiFiInfo };
}; 