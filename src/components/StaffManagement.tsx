import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { UserPlus, Trash2, AlertTriangle } from 'lucide-react';
import { useStaff } from '@/hooks/useStaff';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface StaffMember {
  id: string;
  user_id: string;
  full_name: string | null;
  role: string | null;
  email: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

const StaffManagement = () => {
  const { staff, loading, refetch, error: staffError } = useStaff();
  const { user } = useAuth();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [staffToDelete, setStaffToDelete] = useState<StaffMember | null>(null);
  const [staffWithEmails, setStaffWithEmails] = useState<StaffMember[]>([]);

  // Form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('employee');

  // Check if current user is admin
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminCheckLoading, setAdminCheckLoading] = useState(true);

  // Check admin status from profiles table
  useEffect(() => {
    const checkAdminStatus = async () => {
      if (!user) {
        setIsAdmin(false);
        setAdminCheckLoading(false);
        return;
      }

      try {
        // Check admin status from profiles table
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('role')
          .eq('user_id', user.id)
          .single();

        if (error) {
          console.error('Error checking admin status:', error);
          // Fallback to user_metadata check
          setIsAdmin(user?.user_metadata?.role === 'admin');
        } else {
          setIsAdmin(profile?.role === 'admin');
        }
      } catch (error) {
        console.error('Error in admin check:', error);
        // Fallback to user_metadata check
        setIsAdmin(user?.user_metadata?.role === 'admin');
      } finally {
        setAdminCheckLoading(false);
      }
    };

    checkAdminStatus();
  }, [user]);

  // Add a note about admin permissions
  const showAdminNote = !isAdmin;

  // Fetch email addresses for staff members
  const fetchStaffEmails = async (staffList: StaffMember[]) => {
    try {
      console.log('🔍 Processing staff emails:', staffList.length, 'members');
      
      // Use emails directly from the database since they're now populated
      const staffWithEmails = staffList.map((staffMember) => {
        if (staffMember.email && staffMember.email !== null) {
          console.log('✅ Email found for:', staffMember.full_name, staffMember.email);
          return staffMember;
        } else {
          console.log('❌ No email for:', staffMember.full_name);
          return { ...staffMember, email: 'Email not available' };
        }
      });

      console.log('✅ Final staff with emails:', staffWithEmails);
      setStaffWithEmails(staffWithEmails);
    } catch (error) {
      console.error('❌ Error in fetchStaffEmails:', error);
      setStaffWithEmails(staffList);
    }
  };

  // Update staff emails when staff data changes
  useEffect(() => {
    console.log('🔄 Staff data changed:', staff);
    if (staff && staff.length > 0) {
      fetchStaffEmails(staff);
    } else {
      console.log('📭 No staff data available');
      setStaffWithEmails([]);
    }
  }, [staff]);

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Check if current user is admin
      if (!isAdmin) {
        toast({
          title: "Permission Denied",
          description: "Only administrators can create staff accounts.",
          variant: "destructive",
        });
        return;
      }

      // Method 1: Try to create user with admin privileges (if available)
      try {
        const { data: authData, error: authError } = await supabase.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: {
            name: fullName,
            role: role
          }
        });

        if (authError) {
          throw authError;
        }

        // Create profile in profiles table
        const { data: existingProfile, error: existingProfileError } = await supabase
          .from('profiles')
          .select('id')
          .eq('user_id', authData.user.id)
          .single();

        if (existingProfileError && existingProfileError.code !== 'PGRST116') {
          // Only ignore 'no rows found' error
          console.error('Error checking for existing profile:', existingProfileError?.message, existingProfileError);
          toast({
            title: "Error",
            description: "Failed to check for existing profile",
            variant: "destructive",
          });
          return;
        }

        if (!existingProfile) {
          const { error: profileError } = await supabase
            .from('profiles')
            .insert({
              user_id: authData.user.id,
              full_name: fullName,
              role: role,
              email: email
            });

          if (profileError) {
            console.error('Error creating profile:', profileError?.message, profileError);
            toast({
              title: "Error",
              description: `User created but profile creation failed: ${profileError?.message}`,
              variant: "destructive",
            });
            return;
          }
        }

        toast({
          title: "Success",
          description: "Staff member created successfully",
        });

        // Reset form
        setEmail('');
        setPassword('');
        setFullName('');
        setRole('employee');
        setIsOpen(false);

        // Refresh staff list
        refetch();
        return;

      } catch (adminError) {
        console.log('Admin creation failed, trying alternative method:', adminError);
        
        // Method 2: Create profile only and provide signup instructions
        // Generate a proper UUID format for temporary user_id
        const generateUUID = () => {
          return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
          });
        };
        
        const tempUserId = generateUUID();
        
        const { error: profileError } = await supabase
          .from('profiles')
          .insert({
            user_id: tempUserId,
            full_name: fullName,
            role: role,
            email: email
          });

        if (profileError) {
          console.error('Error creating profile:', profileError);
          toast({
            title: "Error",
            description: "Failed to create staff profile",
            variant: "destructive",
          });
          return;
        }

        toast({
          title: "Profile Created",
          description: `Profile created for ${fullName}. The user should sign up with email: ${email}`,
        });

        // Reset form
        setEmail('');
        setPassword('');
        setFullName('');
        setRole('employee');
        setIsOpen(false);

        // Refresh staff list
        refetch();
      }
    } catch (error) {
      console.error('Unexpected error:', error);
      
      // Final fallback: Just create the profile and provide instructions
      try {
        console.log('Using fallback method for staff creation...');
        
        const generateUUID = () => {
          return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
          });
        };
        
        const tempUserId = generateUUID();
        
        const { error: profileError } = await supabase
          .from('profiles')
          .insert({
            user_id: tempUserId,
            full_name: fullName,
            role: role,
            email: email
          });

        if (profileError) {
          console.error('Error creating profile:', profileError);
          toast({
            title: "Error",
            description: "Failed to create staff profile",
            variant: "destructive",
          });
          return;
        }

        toast({
          title: "Profile Created",
          description: `Profile created for ${fullName}. The user should sign up with email: ${email}`,
        });

        // Reset form
        setEmail('');
        setPassword('');
        setFullName('');
        setRole('employee');
        setIsOpen(false);

        // Refresh staff list
        refetch();
      } catch (fallbackError) {
        console.error('Fallback method also failed:', fallbackError);
        toast({
          title: "Error",
          description: "Failed to create staff member. Please try again.",
          variant: "destructive",
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteStaff = async (staffMember: StaffMember) => {
    setDeleteLoading(true);
    try {
      // Delete from profiles table first
      const { error: profileError } = await supabase
        .from('profiles')
        .delete()
        .eq('id', staffMember.id);

      if (profileError) {
        console.error('Error deleting profile:', profileError);
        toast({
          title: "Error",
          description: "Failed to delete staff member",
          variant: "destructive",
        });
        return;
      }

      // Delete from auth (requires admin privileges)
      const { error: authError } = await supabase.auth.admin.deleteUser(staffMember.user_id);

      if (authError) {
        console.error('Error deleting user from auth:', authError);
        toast({
          title: "Warning",
          description: "Profile deleted but user account deletion failed",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Success",
          description: "Staff member deleted successfully",
        });
      }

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
      setDeleteLoading(false);
      setStaffToDelete(null);
    }
  };

  const confirmDelete = (staffMember: StaffMember) => {
    setStaffToDelete(staffMember);
  };

  if (!isAdmin && !adminCheckLoading) {
    return (
      <Card className="bg-yellow-50/70 backdrop-blur-sm border-yellow-200/50">
        <CardContent className="p-6">
          <div className="text-center">
            <AlertTriangle className="w-8 h-8 text-yellow-600 mx-auto mb-4" />
            <p className="text-yellow-600 font-medium">Admin Access Required</p>
            <p className="text-yellow-500 text-sm mt-2">
              You need admin privileges to manage staff accounts.
            </p>
            <div className="mt-4 space-y-2">
              <Button 
                onClick={async () => {
                  console.log('🔍 Debug: Checking admin permissions...');
                  console.log('🔍 Current user:', user);
                  console.log('🔍 User metadata:', user?.user_metadata);
                  console.log('🔍 Is admin check:', isAdmin);
                  console.log('🔍 Admin check loading:', adminCheckLoading);
                  
                  // Test profile access
                  try {
                    const { data: testProfile, error: testError } = await supabase
                      .from('profiles')
                      .select('*')
                      .limit(1);
                    
                    console.log('🔍 Profile access test:', { data: testProfile, error: testError });
                    
                    if (testError) {
                      console.error('❌ Profile access blocked by RLS:', testError);
                    } else {
                      console.log('✅ Profile access working');
                    }
                  } catch (error) {
                    console.error('❌ Profile access error:', error);
                  }
                  
                  toast({
                    title: "Debug Info",
                    description: "Check console for authentication and RLS details",
                  });
                }}
                variant="outline"
                size="sm"
                className="w-full sm:w-auto"
              >
                Debug Admin Access
              </Button>
              <p className="text-xs text-yellow-400">
                Current user role: {user?.user_metadata?.role || 'not set'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (adminCheckLoading) {
    return (
      <Card className="bg-blue-50/70 backdrop-blur-sm border-blue-200/50">
        <CardContent className="p-6">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-blue-600 font-medium">Checking Admin Permissions...</p>
            <p className="text-blue-500 text-sm mt-2">
              Verifying your access level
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
          <CardTitle className="text-lg">Staff Management</CardTitle>
          <CardDescription>Create and manage staff accounts</CardDescription>
        </div>
        <div className="flex gap-2">
          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700">
                <UserPlus className="w-4 h-4 mr-2" />
                Add Staff
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Create New Staff Account</DialogTitle>
                <DialogDescription>
                  Create a new staff account with email and password
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateStaff} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full Name</Label>
                  <Input
                    id="fullName"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter full name"
                    required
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
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create password"
                    required
                    minLength={6}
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
                    onClick={() => setIsOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isLoading}>
                    {isLoading ? 'Creating...' : 'Create Staff'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
          <CardContent className="p-6">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-500">Loading staff data...</p>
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
              <p className="text-red-600 font-medium">Error Loading Staff</p>
              <p className="text-red-500 text-sm mt-2">{staffError}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Staff Table */}
      {!loading && staffWithEmails && staffWithEmails.length > 0 && (
        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
          <CardHeader>
            <CardTitle>Staff Members</CardTitle>
            <CardDescription>Manage existing staff accounts</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Profile</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {staffWithEmails.map((staffMember) => (
                  <TableRow key={staffMember.id}>
                    <TableCell>
                      <Avatar className="h-10 w-10">
                        <AvatarImage 
                          src={staffMember.avatar_url || undefined} 
                          alt={staffMember.full_name || 'User'} 
                        />
                        <AvatarFallback className="bg-gradient-to-r from-blue-600 to-purple-600 text-white">
                          {staffMember.full_name?.split(' ').map((n: string) => n[0]).join('') || 'U'}
                        </AvatarFallback>
                      </Avatar>
                    </TableCell>
                    <TableCell className="font-medium">
                      {staffMember.full_name}
                    </TableCell>
                    <TableCell>
                      {staffMember.email}
                    </TableCell>
                    <TableCell>
                      <Badge variant={staffMember.role === 'admin' ? 'default' : 'secondary'}>
                        {staffMember.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {new Date(staffMember.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => confirmDelete(staffMember)}
                        disabled={deleteLoading}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* No Staff State */}
      {!loading && (!staffWithEmails || staffWithEmails.length === 0) && (
        <Card className="bg-yellow-50/70 backdrop-blur-sm border-yellow-200/50">
          <CardContent className="p-6">
            <div className="text-center">
              <UserPlus className="w-8 h-8 text-yellow-600 mx-auto mb-4" />
              <p className="text-yellow-600 font-medium">No Staff Members</p>
              <p className="text-yellow-500 text-sm mt-2">
                Create your first staff member using the "Add Staff" button above.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!staffToDelete} onOpenChange={() => setStaffToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Delete</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete {staffToDelete?.full_name}? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end space-x-3">
            <Button
              variant="outline"
              onClick={() => setStaffToDelete(null)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => staffToDelete && handleDeleteStaff(staffToDelete)}
              disabled={deleteLoading}
            >
              {deleteLoading ? 'Deleting...' : 'Delete'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default StaffManagement;