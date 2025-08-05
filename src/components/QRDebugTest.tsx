import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { QrCode, TestTube, AlertCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

const QRDebugTest = () => {
  const [testResults, setTestResults] = useState<string[]>([]);
  const [isTesting, setIsTesting] = useState(false);

  const addResult = (message: string) => {
    setTestResults(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const testQRSystem = async () => {
    setIsTesting(true);
    setTestResults([]);
    
    try {
      addResult('Starting QR system test...');

      // Test 1: Check if qr_codes table exists
      addResult('Test 1: Checking qr_codes table...');
      const { data: tableCheck, error: tableError } = await supabase
        .from('qr_codes')
        .select('count')
        .limit(1);

      if (tableError) {
        addResult(`❌ Table error: ${tableError.message}`);
        return;
      }
      addResult('✅ qr_codes table exists');

      // Test 2: Check if we can insert a QR code
      addResult('Test 2: Testing QR code insertion...');
      const testCode = `HIVE-TEST-${Date.now()}`;
      const { data: insertData, error: insertError } = await supabase
        .from('qr_codes')
        .insert({
          code: testCode,
          valid_date: new Date().toISOString().split('T')[0],
          expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
          is_active: true
        })
        .select()
        .single();

      if (insertError) {
        addResult(`❌ Insert error: ${insertError.message}`);
        return;
      }
      addResult(`✅ QR code inserted: ${insertData.code}`);

      // Test 3: Check if we can query QR codes
      addResult('Test 3: Testing QR code query...');
      const { data: queryData, error: queryError } = await supabase
        .from('qr_codes')
        .select('*')
        .eq('is_active', true)
        .limit(5);

      if (queryError) {
        addResult(`❌ Query error: ${queryError.message}`);
        return;
      }
      addResult(`✅ Found ${queryData.length} QR codes`);

      // Test 4: Test the generate function
      addResult('Test 4: Testing generate_qr_code function...');
      const { data: functionResult, error: functionError } = await supabase.rpc('generate_qr_code');

      if (functionError) {
        addResult(`❌ Function error: ${functionError.message}`);
      } else {
        addResult(`✅ Function generated: ${functionResult}`);
      }

      // Test 5: Test the validate function
      addResult('Test 5: Testing validate_qr_code function...');
      const { data: validateResult, error: validateError } = await supabase.rpc('validate_qr_code', {
        p_code: testCode
      });

      if (validateError) {
        addResult(`❌ Validate function error: ${validateError.message}`);
      } else {
        addResult(`✅ Validate function result: ${validateResult}`);
      }

      // Test 6: Check qr_scans table
      addResult('Test 6: Testing qr_scans table...');
      const { data: scansData, error: scansError } = await supabase
        .from('qr_scans')
        .select('count')
        .limit(1);

      if (scansError) {
        addResult(`❌ Scans table error: ${scansError.message}`);
      } else {
        addResult('✅ qr_scans table exists');
      }

      addResult('🎉 All tests completed!');

    } catch (error) {
      addResult(`❌ Unexpected error: ${error}`);
    } finally {
      setIsTesting(false);
    }
  };

  const clearResults = () => {
    setTestResults([]);
  };

  return (
    <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TestTube className="w-5 h-5 text-blue-600" />
          QR System Debug Test
        </CardTitle>
        <CardDescription>
          Test the QR code system step by step
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Button onClick={testQRSystem} disabled={isTesting}>
            <QrCode className="w-4 h-4 mr-2" />
            {isTesting ? 'Testing...' : 'Run Tests'}
          </Button>
          <Button onClick={clearResults} variant="outline">
            Clear Results
          </Button>
        </div>

        {testResults.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-medium">Test Results:</h4>
            <div className="max-h-60 overflow-y-auto bg-gray-50 p-3 rounded text-sm">
              {testResults.map((result, index) => (
                <div key={index} className="mb-1">
                  {result}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="p-4 bg-blue-50 rounded-lg">
          <h4 className="font-medium text-blue-800 mb-2">What This Tests:</h4>
          <ul className="text-sm text-blue-700 space-y-1">
            <li>• Database table existence</li>
            <li>• QR code insertion</li>
            <li>• QR code querying</li>
            <li>• Database functions</li>
            <li>• RLS policies</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default QRDebugTest; 