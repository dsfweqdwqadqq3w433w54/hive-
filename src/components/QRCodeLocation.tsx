import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { QrCode, Camera, MapPin, CheckCircle, AlertTriangle } from 'lucide-react';
import { useQRCode } from '@/hooks/useQRCode';
import { useToast } from '@/hooks/use-toast';

interface QRCodeLocationProps {
  onLocationVerified: (location: { lat: number; lng: number; area: string }) => void;
  userLocation?: { lat: number; lng: number };
}

const QRCodeLocation = ({ onLocationVerified, userLocation }: QRCodeLocationProps) => {
  const [qrCode, setQrCode] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [manualLocation, setManualLocation] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const { validateQRCode } = useQRCode();
  const { toast } = useToast();

  // Office location coordinates
  const officeLocation = { lat: 6.6885, lng: -1.6244, area: 'Kumasi Hive Office' };

  const handleQRCodeSubmit = async () => {
    if (!qrCode.trim()) {
      toast({
        title: "Invalid QR Code",
        description: "Please enter a valid QR code",
        variant: "destructive",
      });
      return;
    }

    setIsValidating(true);
    try {
      const result = await validateQRCode(qrCode, userLocation);
      
      if (result.valid) {
        toast({
          title: "QR Code Valid",
          description: "QR code verification successful",
        });
        
        // Use office location for QR code verification
        onLocationVerified(officeLocation);
      } else {
        toast({
          title: "QR Code Invalid",
          description: result.reason || "QR code verification failed",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Verification Error",
        description: "Failed to verify QR code",
        variant: "destructive",
      });
    } finally {
      setIsValidating(false);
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
    // For now, we'll simulate scanning a QR code
    setTimeout(() => {
      setIsScanning(false);
      // Simulate scanning a QR code - you would get this from the scanner
      setQrCode('HIVE-SAMPLE-CODE');
    }, 2000);
  };

  return (
    <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <QrCode className="w-5 h-5 text-purple-600" />
          QR Code Verification
        </CardTitle>
        <CardDescription>
          Scan QR code or enter code manually for location verification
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
            <Button 
              onClick={handleQRCodeSubmit}
              disabled={isValidating || !qrCode.trim()}
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              {isValidating ? 'Verifying...' : 'Verify'}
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

        {/* QR Code Info */}
        <div className="p-4 bg-blue-50 rounded-lg">
          <h4 className="font-medium text-blue-800 mb-2">QR Code Information:</h4>
          <div className="space-y-1 text-sm text-blue-700">
            <div>• QR codes are generated by admins and expire every 5 minutes</div>
            <div>• Enter the code manually if you can't scan it</div>
            <div>• This provides backup verification when GPS/WiFi fails</div>
            <div>• All QR verifications are logged with location data</div>
          </div>
        </div>

        {/* Instructions */}
        <div className="p-4 bg-gray-50 rounded-lg">
          <h4 className="font-medium text-gray-800 mb-2">Instructions:</h4>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>• Get the current QR code from your admin or reception</li>
            <li>• Enter the code manually in the input field above</li>
            <li>• Or use the scan button if you have camera access</li>
            <li>• Click "Verify" to confirm your location</li>
            <li>• This verifies you are at the office for check-in</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default QRCodeLocation; 