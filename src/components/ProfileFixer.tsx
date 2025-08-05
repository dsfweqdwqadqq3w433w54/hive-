import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { User, AlertTriangle, CheckCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { fixUserProfile } from '@/utils/fixUserProfile';

const ProfileFixer = () => {
  const [userId, setUserId] = useState('c6c1689f-afb2-4959-8af2-150ffe6589f7');
  const [isFixing, setIsFixing] = useState(false);
  const [result, setResult] = useState<string>('');
  const { toast } = useToast();

  const handleFixProfile = async () => {
    if (!userId.trim()) {
      toast({
        title: "Error",
        description: "Please enter a user ID",
        variant: "destructive",
      });
      return;
    }

    setIsFixing(true);
    try {
      const result = await fixUserProfile(userId);
      setResult(result.success ? result.message : result.error);
      
      toast({
        title: result.success ? "Profile Fixed" : "Fix Failed",
        description: result.success ? result.message : result.error,
        variant: result.success ? "default" : "destructive",
      });
    } catch (error) {
      setResult('Error occurred while fixing profile');
      toast({
        title: "Error",
        description: "Failed to fix user profile",
        variant: "destructive",
      });
    } finally {
      setIsFixing(false);
    }
  };

  return (
    <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-orange-600" />
          Fix User Profile
        </CardTitle>
        <CardDescription>
          Fix the missing user profile issue
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>User ID</Label>
          <Input
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            placeholder="Enter user ID to fix"
          />
        </div>

        <Button 
          onClick={handleFixProfile} 
          disabled={isFixing}
          className="w-full"
        >
          <User className="w-4 h-4 mr-2" />
          {isFixing ? 'Fixing Profile...' : 'Fix User Profile'}
        </Button>

        {result && (
          <div className="p-3 bg-gray-100 rounded">
            <p className="text-sm">{result}</p>
          </div>
        )}

        <div className="p-4 bg-blue-50 rounded-lg">
          <h4 className="font-medium text-blue-800 mb-2">Instructions:</h4>
          <ul className="text-sm text-blue-700 space-y-1">
            <li>• Enter the user ID that's causing the 406 error</li>
            <li>• Click "Fix User Profile" to create the missing profile</li>
            <li>• This will create a profile with default values</li>
            <li>• The user can then sign in normally</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default ProfileFixer; 