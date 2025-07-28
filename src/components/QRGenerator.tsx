
import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, Download, QrCode, Clock, Shield, Copy } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";

const QRGenerator = () => {
  const [currentCode, setCurrentCode] = useState('HIVE-20240627-A8F2');
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutes in seconds
  const [isActive, setIsActive] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(timeLeft - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      generateNewCode();
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft]);

  const generateNewCode = () => {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    const newCode = `HIVE-${timestamp}-${random}`;
    setCurrentCode(newCode);
    setTimeLeft(300);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(currentCode);
    toast({
      title: "Code Copied",
      description: "QR code has been copied to clipboard",
    });
  };

  const downloadQR = () => {
    toast({
      title: "Download Started",
      description: "QR code image is being downloaded",
    });
  };

  return (
    <div className="space-y-6">
      {/* Current QR Code */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <QrCode className="w-5 h-5 text-purple-600" />
              Current QR Code
            </CardTitle>
            <CardDescription>
              Staff can scan this code as backup verification method
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* QR Code Display */}
            <div className="flex justify-center">
              <div className="w-64 h-64 bg-white rounded-lg border-2 border-gray-200 flex items-center justify-center shadow-lg">
                <div className="w-56 h-56 bg-gradient-to-br from-gray-100 to-gray-300 rounded-lg flex items-center justify-center">
                  <div className="grid grid-cols-8 gap-1">
                    {/* Simulated QR Code Pattern */}
                    {Array.from({ length: 64 }).map((_, i) => (
                      <div
                        key={i}
                        className={`w-2 h-2 ${
                          Math.random() > 0.5 ? 'bg-black' : 'bg-white'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Code Info */}
            <div className="text-center space-y-2">
              <div className="flex items-center justify-center gap-2">
                <code className="px-3 py-1 bg-gray-100 rounded text-sm font-mono">
                  {currentCode}
                </code>
                <Button variant="ghost" size="sm" onClick={copyToClipboard}>
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
              
              <div className="flex items-center justify-center gap-4">
                <div className="flex items-center gap-1">
                  <Clock className="w-4 h-4 text-orange-600" />
                  <span className="text-sm font-medium">Expires in: {formatTime(timeLeft)}</span>
                </div>
                <Badge className={isActive ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>
                  {isActive ? "Active" : "Expired"}
                </Badge>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <Button onClick={generateNewCode} className="flex-1 bg-purple-600 hover:bg-purple-700">
                <RefreshCw className="w-4 h-4 mr-2" />
                Generate New
              </Button>
              <Button variant="outline" onClick={downloadQR}>
                <Download className="w-4 h-4 mr-2" />
                Download
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* QR Settings & History */}
        <div className="space-y-6">
          {/* Settings */}
          <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-blue-600" />
                QR Code Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Auto-refresh interval</span>
                <Badge className="bg-blue-100 text-blue-800">5 minutes</Badge>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Usage tracking</span>
                <Badge className="bg-green-100 text-green-800">Enabled</Badge>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Location binding</span>
                <Badge className="bg-purple-100 text-purple-800">Required</Badge>
              </div>

              <Button variant="outline" className="w-full">
                Configure Settings
              </Button>
            </CardContent>
          </Card>

          {/* Recent Usage */}
          <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
            <CardHeader>
              <CardTitle>Recent QR Scans</CardTitle>
              <CardDescription>Latest backup authentications</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  { name: "Kofi Mensah", time: "09:15 AM", status: "success" },
                  { name: "Sarah Okoye", time: "08:45 AM", status: "success" },
                  { name: "David Asiedu", time: "08:32 AM", status: "failed" },
                  { name: "Grace Amoah", time: "08:28 AM", status: "success" }
                ].map((scan, index) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-gray-50/70 rounded">
                    <div>
                      <p className="text-sm font-medium">{scan.name}</p>
                      <p className="text-xs text-gray-500">{scan.time}</p>
                    </div>
                    <Badge className={
                      scan.status === 'success' 
                        ? "bg-green-100 text-green-800" 
                        : "bg-red-100 text-red-800"
                    }>
                      {scan.status === 'success' ? 'Success' : 'Failed'}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Statistics */}
      <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
        <CardHeader>
          <CardTitle>QR Code Analytics</CardTitle>
          <CardDescription>Usage statistics and performance metrics</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">127</div>
              <p className="text-sm text-gray-500">Total Scans Today</p>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">98.4%</div>
              <p className="text-sm text-gray-500">Success Rate</p>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">12</div>
              <p className="text-sm text-gray-500">Unique Users</p>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">15%</div>
              <p className="text-sm text-gray-500">Backup Usage</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Instructions */}
      <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
        <CardHeader>
          <CardTitle>How to Use QR Code Backup</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold mb-3">For Staff:</h4>
              <ol className="list-decimal list-inside space-y-2 text-sm text-gray-600">
                <li>Open the Kumasi Hive attendance app</li>
                <li>Tap "QR Scan" if GPS/WiFi verification fails</li>
                <li>Point camera at the QR code displayed at reception</li>
                <li>Wait for successful scan confirmation</li>
                <li>Complete sign-in process</li>
              </ol>
            </div>
            <div>
              <h4 className="font-semibold mb-3">For Admins:</h4>
              <ul className="list-disc list-inside space-y-2 text-sm text-gray-600">
                <li>QR codes refresh automatically every 5 minutes</li>
                <li>Display the current code at reception desk</li>
                <li>Monitor usage through the analytics dashboard</li>
                <li>Generate new codes manually if needed</li>
                <li>All QR scans are logged with location verification</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default QRGenerator;
