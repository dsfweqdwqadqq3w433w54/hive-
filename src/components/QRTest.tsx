import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useQRCode } from '@/hooks/useQRCode';
import { useToast } from '@/hooks/use-toast';

const QRTest = () => {
  const [testCode, setTestCode] = useState('');
  const [testResult, setTestResult] = useState<string>('');
  const { validateQRCode, generateQRCode, currentQR } = useQRCode();
  const { toast } = useToast();

  const handleTestValidation = async () => {
    if (!testCode.trim()) {
      toast({
        title: "Error",
        description: "Please enter a QR code to test",
        variant: "destructive",
      });
      return;
    }

    try {
      const result = await validateQRCode(testCode);
      setTestResult(result.valid ? 'Valid' : `Invalid: ${result.reason}`);
      
      toast({
        title: result.valid ? "QR Code Valid" : "QR Code Invalid",
        description: result.valid ? "Code verification successful" : result.reason,
        variant: result.valid ? "default" : "destructive",
      });
    } catch (error) {
      setTestResult('Error occurred');
      toast({
        title: "Test Error",
        description: "Failed to test QR code",
        variant: "destructive",
      });
    }
  };

  const handleGenerateTestCode = async () => {
    try {
      await generateQRCode();
      if (currentQR) {
        setTestCode(currentQR.code);
      }
      toast({
        title: "Test Code Generated",
        description: "New QR code created for testing",
      });
    } catch (error) {
      toast({
        title: "Generation Failed",
        description: "Failed to generate test code",
        variant: "destructive",
      });
    }
  };

  return (
    <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
      <CardHeader>
        <CardTitle>QR Code Test</CardTitle>
        <CardDescription>Test QR code validation functionality</CardDescription>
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
            <Button onClick={handleTestValidation}>
              Test
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Test Result</Label>
          <div className="p-2 bg-gray-100 rounded">
            <p className="text-sm">{testResult || 'No test performed yet'}</p>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Current QR Code</Label>
          <div className="p-2 bg-gray-100 rounded">
            <p className="text-sm font-mono">{currentQR?.code || 'No active QR code'}</p>
          </div>
        </div>

        <Button onClick={handleGenerateTestCode} variant="outline">
          Generate Test Code
        </Button>
      </CardContent>
    </Card>
  );
};

export default QRTest; 