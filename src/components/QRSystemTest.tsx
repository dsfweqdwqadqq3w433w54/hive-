import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { QrCode, TestTube, CheckCircle, XCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

const QRSystemTest = () => {
  const [testCode, setTestCode] = useState('HIVE-SAMPLE-CODE');
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<string>('');
  const { toast } = useToast();

  const testQRCode = async () => {
    setIsTesting(true);
    try {
      // Test the QR code validation
      const { data, error } = await supabase
        .from('qr_codes')
        .select('*')
        .eq('code', testCode)
        .eq('is_active', true)
        .single();

      if (error) {
        setTestResult(`Error: ${error.message}`);
        toast({
          title: "Test Failed",
          description: error.message,
          variant: "destructive",
        });
      } else if (data) {
        const now = new Date();
        const expiresAt = new Date(data.expires_at);
        const isValid = expiresAt > now;

        if (isValid) {
          setTestResult(`✅ Valid QR Code: ${data.code}`);
          toast({
            title: "QR Code Valid",
            description: "Code is active and not expired",
          });
        } else {
          setTestResult(`❌ Expired QR Code: ${data.code}`);
          toast({
            title: "QR Code Expired",
            description: "Code has expired",
            variant: "destructive",
          });
        }
      } else {
        setTestResult(`❌ QR Code not found: ${testCode}`);
        toast({
          title: "QR Code Not Found",
          description: "Code does not exist in database",
          variant: "destructive",
        });
      }
    } catch (error) {
      setTestResult(`Error: ${error}`);
      toast({
        title: "Test Error",
        description: "Failed to test QR code",
        variant: "destructive",
      });
    } finally {
      setIsTesting(false);
    }
  };

  const checkQRCodesTable = async () => {
    try {
      const { data, error } = await supabase
        .from('qr_codes')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(5);

      if (error) {
        toast({
          title: "Database Error",
          description: error.message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "QR Codes Found",
          description: `${data.length} QR codes in database`,
        });
        console.log('QR Codes in database:', data);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to check QR codes table",
        variant: "destructive",
      });
    }
  };

  return (
    <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TestTube className="w-5 h-5 text-blue-600" />
          QR System Test
        </CardTitle>
        <CardDescription>
          Test the QR code system functionality
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>Test QR Code</Label>
          <div className="flex gap-2">
            <Input
              value={testCode}
              onChange={(e) => setTestCode(e.target.value)}
              placeholder="Enter QR code to test"
            />
            <Button onClick={testQRCode} disabled={isTesting}>
              <QrCode className="w-4 h-4 mr-2" />
              {isTesting ? 'Testing...' : 'Test'}
            </Button>
          </div>
        </div>

        {testResult && (
          <div className="p-3 bg-gray-100 rounded">
            <p className="text-sm font-mono">{testResult}</p>
          </div>
        )}

        <div className="flex gap-2">
          <Button onClick={checkQRCodesTable} variant="outline">
            Check Database
          </Button>
        </div>

        <div className="p-4 bg-blue-50 rounded-lg">
          <h4 className="font-medium text-blue-800 mb-2">Test Instructions:</h4>
          <ul className="text-sm text-blue-700 space-y-1">
            <li>• Enter a QR code to test validation</li>
            <li>• Use "HIVE-SAMPLE-CODE" for testing</li>
            <li>• Click "Check Database" to see all QR codes</li>
            <li>• Check browser console for detailed results</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default QRSystemTest; 