import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { User, Edit, Save, X, AlertTriangle } from 'lucide-react';
import { useStaff } from '@/hooks/useStaff';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface Profile {
  id: string;
  user_id: string;
  full_name: string | null;
  role: string | null;
  email: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

const ProfileManagement = () => {
  const { staff, loading, refetch, error: staffError } = useStaff();
  const { user } = useAuth();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Form state for editing
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('employee');
  const [email, setEmail] = useState('');

  // Check if current user is admin
  const isAdmin = user?.user_metadata?.role === 'admin';

  const handleEditProfile = (profile: Profile) => {
    setEditingProfile(profile);
    setFullName(profile.full_name || '');
    setRole(profile.role || 'employee');
    setEmail(profile.email || '');
    setIsOpen(true);
  };

  const handleSaveProfile = async () => {
    if (!editingProfile) return;

    setIsLoading(true);

    try {
      // Update profile in profiles table
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          full_name: fullName,
          role: role,
          email: email
        })
        .eq('id', editingProfile.id);

      if (profileError) {
        console.error('Error updating profile:', profileError);
        toast({
          title: "Error",
          description: "Failed to update profile",
          variant: "destructive",
        });
        return;
      }

      // Update user metadata in auth
      const { error: authError } = await supabase.auth.admin.updateUserById(
        editingProfile.user_id,
        {
          user_metadata: {
            name: fullName,
            role: role
          }
        }
      );

      if (authError) {
        console.error('Error updating auth user:', authError);
        toast({
          title: "Warning",
          description: "Profile updated but auth update failed",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Success",
          description: "Profile updated successfully",
        });
      }

      // Reset form
      setEditingProfile(null);
      setFullName('');
      setRole('employee');
      setEmail('');
      setIsOpen(false);

      // Refresh staff list
      refetch();
    } catch (error) {
      console.error('Unexpected error:', error);
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    setEditingProfile(null);
    setFullName('');
    setRole('employee');
    setEmail('');
    setIsOpen(false);
  };

  if (!isAdmin) {
    return (
      <Card className="bg-yellow-50/70 backdrop-blur-sm border-yellow-200/50">
        <CardContent className="p-6">
          <div className="text-center">
            <AlertTriangle className="w-8 h-8 text-yellow-600 mx-auto mb-4" />
            <p className="text-yellow-600 font-medium">Admin Access Required</p>
            <p className="text-yellow-500 text-sm mt-2">
              You need admin privileges to manage user profiles.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <CardTitle className="text-lg">Profile Management</CardTitle>
          <CardDescription>Edit user profiles and roles</CardDescription>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
          <CardContent className="p-6">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-500">Loading profiles...</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Error State */}
      {staffError && (
        <Card className="bg-red-50/70 backdrop-blur-sm border-red-200/50">
          <CardContent className="p-6">
            <div className="text-center">
              <AlertTriangle className="w-8 h-8 text-red-600 mx-auto mb-4" />
              <p className="text-red-600 font-medium">Error Loading Profiles</p>
              <p className="text-red-500 text-sm mt-2">{staffError}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Profiles Table */}
      {!loading && staff && staff.length > 0 && (
        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
          <CardHeader>
            <CardTitle>User Profiles</CardTitle>
            <CardDescription>Manage user information and roles</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {staff.map((profile) => (
                  <TableRow key={profile.id}>
                    <TableCell className="font-medium">
                      {profile.full_name}
                    </TableCell>
                    <TableCell>{profile.email || 'Email not available'}</TableCell>
                    <TableCell>
                      <Badge variant={profile.role === 'admin' ? 'default' : 'secondary'}>
                        {profile.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {new Date(profile.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Dialog open={isOpen && editingProfile?.id === profile.id} onOpenChange={setIsOpen}>
                        <DialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditProfile(profile)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md">
                          <DialogHeader>
                            <DialogTitle>Edit Profile</DialogTitle>
                            <DialogDescription>
                              Update user information and role
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div className="space-y-2">
                              <Label htmlFor="fullName">Full Name</Label>
                              <Input
                                id="fullName"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                placeholder="Enter full name"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="email">Email</Label>
                              <Input
                                id="email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Enter email address"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="role">Role</Label>
                              <Select value={role} onValueChange={setRole}>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="employee">Employee</SelectItem>
                                  <SelectItem value="admin">Admin</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="flex justify-end space-x-3 pt-4">
                              <Button
                                type="button"
                                variant="outline"
                                onClick={handleCancel}
                              >
                                <X className="w-4 h-4 mr-2" />
                                Cancel
                              </Button>
                              <Button
                                type="button"
                                onClick={handleSaveProfile}
                                disabled={isLoading}
                              >
                                <Save className="w-4 h-4 mr-2" />
                                {isLoading ? 'Saving...' : 'Save Changes'}
                              </Button>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* No Profiles State */}
      {!loading && (!staff || staff.length === 0) && (
        <Card className="bg-yellow-50/70 backdrop-blur-sm border-yellow-200/50">
          <CardContent className="p-6">
            <div className="text-center">
              <User className="w-8 h-8 text-yellow-600 mx-auto mb-4" />
              <p className="text-yellow-600 font-medium">No Profiles Found</p>
              <p className="text-yellow-500 text-sm mt-2">
                No user profiles are available to manage.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ProfileManagement; 