import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { QrCode, Camera, MapPin, CheckCircle } from 'lucide-react';

interface QRCodeLocationProps {
  onLocationVerified: (location: { lat: number; lng: number; area: string }) => void;
}

const QRCodeLocation = ({ onLocationVerified }: QRCodeLocationProps) => {
  const [qrCode, setQrCode] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [manualLocation, setManualLocation] = useState('');

  // Predefined office locations with QR codes
  const officeLocations = {
    'KUMASI-HIVE-MAIN-ENTRANCE': { lat: 6.6885, lng: -1.6244, area: 'Main Entrance' },
    'KUMASI-HIVE-OFFICE-FLOOR-1': { lat: 6.6885, lng: -1.6244, area: 'Office Floor 1' },
    'KUMASI-HIVE-OFFICE-FLOOR-2': { lat: 6.6885, lng: -1.6244, area: 'Office Floor 2' },
    'KUMASI-HIVE-CAFETERIA': { lat: 6.6885, lng: -1.6244, area: 'Cafeteria' },
    'KUMASI-HIVE-PARKING': { lat: 6.6885, lng: -1.6244, area: 'Parking Area' }
  };

  const handleQRCodeSubmit = () => {
    const location = officeLocations[qrCode as keyof typeof officeLocations];
    
    if (location) {
      onLocationVerified(location);
    } else {
      alert('Invalid QR code. Please scan a valid office QR code.');
    }
  };

  const handleManualLocation = () => {
    if (manualLocation) {
      // Use a default location for manual entry
      onLocationVerified({
        lat: 6.6885,
        lng: -1.6244,
        area: manualLocation
      });
    }
  };

  const startScanning = () => {
    setIsScanning(true);
    // In a real implementation, you would use a QR code scanner library
    // For now, we'll simulate scanning
    setTimeout(() => {
      setIsScanning(false);
      // Simulate scanning a QR code
      setQrCode('KUMASI-HIVE-MAIN-ENTRANCE');
    }, 2000);
  };

  return (
    <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <QrCode className="w-5 h-5 text-purple-600" />
          Location Verification
        </CardTitle>
        <CardDescription>
          Scan QR code or enter location manually
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        
        {/* QR Code Scanner */}
        <div className="space-y-2">
          <Label>QR Code Scanner</Label>
          <div className="flex gap-2">
            <Button
              onClick={startScanning}
              disabled={isScanning}
              className="flex-1"
            >
              <Camera className="w-4 h-4 mr-2" />
              {isScanning ? 'Scanning...' : 'Scan QR Code'}
            </Button>
          </div>
        </div>

        {/* QR Code Input */}
        <div className="space-y-2">
          <Label>QR Code (Manual Entry)</Label>
          <div className="flex gap-2">
            <Input
              value={qrCode}
              onChange={(e) => setQrCode(e.target.value)}
              placeholder="Enter QR code manually"
            />
            <Button onClick={handleQRCodeSubmit}>
              <CheckCircle className="w-4 h-4 mr-2" />
              Verify
            </Button>
          </div>
        </div>

        {/* Manual Location */}
        <div className="space-y-2">
          <Label>Manual Location Entry</Label>
          <div className="flex gap-2">
            <Input
              value={manualLocation}
              onChange={(e) => setManualLocation(e.target.value)}
              placeholder="e.g., Main Office, Floor 1"
            />
            <Button onClick={handleManualLocation}>
              <MapPin className="w-4 h-4 mr-2" />
              Set Location
            </Button>
          </div>
        </div>

        {/* Valid QR Codes Info */}
        <div className="p-4 bg-blue-50 rounded-lg">
          <h4 className="font-medium text-blue-800 mb-2">Valid QR Codes:</h4>
          <div className="space-y-1 text-sm text-blue-700">
            {Object.entries(officeLocations).map(([code, location]) => (
              <div key={code} className="flex justify-between">
                <span>{location.area}:</span>
                <Badge variant="outline" className="text-xs">{code}</Badge>
              </div>
            ))}
          </div>
        </div>

        {/* Instructions */}
        <div className="p-4 bg-gray-50 rounded-lg">
          <h4 className="font-medium text-gray-800 mb-2">Instructions:</h4>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>• Scan QR codes posted around the office</li>
            <li>• Or enter the QR code manually</li>
            <li>• Or select your location manually</li>
            <li>• This verifies you are at the office</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default QRCodeLocation; 