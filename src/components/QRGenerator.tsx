
import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, Download, QrCode, Clock, Shield, Copy, CheckCircle, Users } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { useQRCode } from "@/hooks/useQRCode";

interface QRScan {
  id: string;
  qr_code_id: string;
  user_id: string;
  scan_time: string;
  status: string;
  location_lat: number | null;
  location_lng: number | null;
  verification_method: string;
  created_at: string;
  profiles?: {
    full_name: string | null;
  } | null;
  qr_codes?: {
    code: string;
  } | null;
}

const QRGenerator = () => {
  const { currentQR, loading, error, generateQRCode, getTimeRemaining, getRecentQRScans } = useQRCode();
  const { toast } = useToast();
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutes in seconds
  const [recentScans, setRecentScans] = useState<QRScan[]>([]);
  const [scansLoading, setScansLoading] = useState(true);
  const [debugInfo, setDebugInfo] = useState<string>('');

  // Update time remaining every second
  useEffect(() => {
    const interval = setInterval(() => {
      if (currentQR) {
        const remaining = getTimeRemaining();
        setTimeLeft(remaining);
        
        // Auto-generate new QR code when expired
        if (remaining <= 0) {
          generateQRCode();
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [currentQR, getTimeRemaining, generateQRCode]);

  // Load recent QR scans
  useEffect(() => {
    const loadRecentScans = async () => {
      setScansLoading(true);
      try {
        console.log('Loading recent QR scans...');
        const scans = await getRecentQRScans();
        console.log('Recent scans loaded:', scans);
        setRecentScans(scans);
        setDebugInfo(`Loaded ${scans.length} scans`);
      } catch (error) {
        console.error('Failed to load recent scans:', error);
        setDebugInfo(`Error loading scans: ${error}`);
      } finally {
        setScansLoading(false);
      }
    };

    loadRecentScans();
    
    // Refresh scans every 30 seconds
    const interval = setInterval(loadRecentScans, 30000);
    return () => clearInterval(interval);
  }, [getRecentQRScans]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatScanTime = (scanTime: string) => {
    const date = new Date(scanTime);
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true 
    });
  };

  const copyToClipboard = () => {
    if (currentQR) {
      navigator.clipboard.writeText(currentQR.code);
      toast({
        title: "Code Copied",
        description: "QR code has been copied to clipboard",
      });
    }
  };

  const downloadQR = () => {
    // For now, just copy the code to clipboard
    if (currentQR) {
      navigator.clipboard.writeText(currentQR.code);
      toast({
        title: "Code Copied",
        description: "QR code has been copied to clipboard for manual entry",
      });
    }
  };

  const handleGenerateNew = async () => {
    try {
      await generateQRCode();
      toast({
        title: "New QR Code Generated",
        description: "A new QR code has been created",
      });
    } catch (error) {
      toast({
        title: "Generation Failed",
        description: "Failed to generate new QR code",
        variant: "destructive",
      });
    }
  };

  // Debug information
  useEffect(() => {
    console.log('QRGenerator Debug Info:', {
      currentQR,
      loading,
      error,
      timeLeft,
      recentScans: recentScans.length,
      scansLoading
    });
  }, [currentQR, loading, error, timeLeft, recentScans, scansLoading]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
          <CardContent className="p-6">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-4"></div>
              <p className="text-gray-500">Loading QR Code...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
          <CardContent className="p-6">
            <div className="text-center">
              <p className="text-red-500 mb-4">Error: {error}</p>
              <Button onClick={handleGenerateNew}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Try Again
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Debug Info (temporary) */}
      {debugInfo && (
        <Card className="bg-yellow-50 border-yellow-200">
          <CardContent className="p-4">
            <p className="text-sm text-yellow-800">Debug: {debugInfo}</p>
          </CardContent>
        </Card>
      )}

      {/* Current QR Code */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
              <div className="w-48 h-48 sm:w-64 sm:h-64 bg-white rounded-lg border-2 border-gray-200 flex items-center justify-center shadow-lg">
                <div className="text-center">
                  <QrCode className="w-24 h-24 sm:w-32 sm:h-32 mx-auto mb-4 text-gray-600" />
                  <p className="text-xs sm:text-sm text-gray-600 font-mono break-all px-2">
                    {currentQR?.code || 'Loading...'}
                  </p>
                </div>
              </div>
            </div>

            {/* Code Info */}
            <div className="text-center space-y-2">
              <div className="flex items-center justify-center gap-2">
                <code className="px-2 py-1 bg-gray-100 rounded text-xs sm:text-sm font-mono break-all">
                  {currentQR?.code || 'Loading...'}
                </code>
                <Button variant="ghost" size="sm" onClick={copyToClipboard}>
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
              
              <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4">
                <div className="flex items-center gap-1">
                  <Clock className="w-4 h-4 text-orange-600" />
                  <span className="text-sm font-medium">Expires in: {formatTime(timeLeft)}</span>
                </div>
                <Badge className={timeLeft > 0 ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>
                  {timeLeft > 0 ? "Active" : "Expired"}
                </Badge>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-2">
              <Button onClick={handleGenerateNew} className="flex-1 bg-purple-600 hover:bg-purple-700">
                <RefreshCw className="w-4 h-4 mr-2" />
                Generate New
              </Button>
              <Button variant="outline" onClick={downloadQR}>
                <Download className="w-4 h-4 mr-2" />
                Copy Code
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
              {scansLoading ? (
                <div className="text-center py-4">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600 mx-auto mb-2"></div>
                  <p className="text-sm text-gray-500">Loading scans...</p>
                </div>
              ) : recentScans.length > 0 ? (
                <div className="space-y-3">
                  {recentScans.map((scan) => (
                    <div key={scan.id} className="flex items-center justify-between p-2 bg-gray-50/70 rounded">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate">{scan.profiles?.full_name || 'Unknown User'}</p>
                        <p className="text-xs text-gray-500">{formatScanTime(scan.scan_time)}</p>
                      </div>
                      <Badge className={`ml-2 flex-shrink-0 ${scan.status === 'success' ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
                        {scan.status === 'success' ? 'Success' : 'Failed'}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4">
                  <p className="text-sm text-gray-500">No recent scans</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* QR Code Analytics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Scans Today</CardTitle>
            <QrCode className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">{recentScans.length}</div>
            <p className="text-xs text-gray-500">QR code scans</p>
          </CardContent>
        </Card>

        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {recentScans.length > 0 ? Math.round((recentScans.filter(s => s.status === 'success').length / recentScans.length) * 100) : 0}%
            </div>
            <p className="text-xs text-gray-500">Successful scans</p>
          </CardContent>
        </Card>

        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Unique Users</CardTitle>
            <Users className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{new Set(recentScans.map(s => s.user_id)).size}</div>
            <p className="text-xs text-gray-500">Different users</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default QRGenerator;
