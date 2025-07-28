
import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { CheckCircle, XCircle, Clock, MapPin, Wifi, AlertTriangle, RefreshCw } from 'lucide-react';
import { useAttendance } from '@/hooks/useAttendance';
import { useStaff } from '@/hooks/useStaff';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

const LiveMonitoring = () => {
  const [refreshing, setRefreshing] = useState(false);
  const { records, loading: attendanceLoading, refetch: refetchAttendance } = useAttendance();
  const { staff, loading: staffLoading } = useStaff();
  const { toast } = useToast();
  const { user } = useAuth();

  // Debug authentication
  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      console.log('Current session:', session);
      console.log('Current user:', user);
      
      if (session?.user) {
        // Check user's profile/role
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', session.user.id)
          .single();
        
        console.log('User profile:', profile);
        console.log('Profile error:', error);
      }
    };
    
    checkAuth();
  }, [user]);

  // Set up real-time subscription for attendance changes
  useEffect(() => {
    // Subscribe to real-time changes on the attendance table
    const channel = supabase
      .channel('attendance_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'attendance'
        },
        (payload) => {
          console.log('Attendance change detected:', payload);
          
          // Determine the type of change and show appropriate notification
          const eventType = payload.eventType;
          const newRecord = payload.new as any;
          const oldRecord = payload.old as any;
          
          let notificationMessage = '';
          let notificationTitle = '';
          
          if (eventType === 'INSERT') {
            notificationTitle = 'Employee Signed In';
            notificationMessage = 'A new attendance record was created';
            
            // Check if the employee is late
            if (newRecord?.sign_in_time) {
              const signInDate = new Date(newRecord.sign_in_time);
              const ghanaTime = new Date(signInDate.toLocaleString("en-US", {timeZone: "Africa/Accra"}));
              const expectedStartTime = new Date(ghanaTime);
              expectedStartTime.setHours(9, 0, 0, 0);
              
              if (ghanaTime > expectedStartTime) {
                const diffMs = ghanaTime.getTime() - expectedStartTime.getTime();
                const diffMinutes = Math.floor(diffMs / (1000 * 60));
                notificationTitle = 'Employee Signed In (Late)';
                notificationMessage = `Employee checked in ${diffMinutes} minutes late`;
              }
            }
          } else if (eventType === 'UPDATE') {
            if (newRecord?.sign_out_time && !oldRecord?.sign_out_time) {
              notificationTitle = 'Employee Signed Out';
              notificationMessage = 'An employee has completed their workday';
            } else {
              notificationTitle = 'Attendance Updated';
              notificationMessage = 'An attendance record was modified';
            }
          }
          
          // Show toast notification
          if (notificationTitle) {
            toast({
              title: notificationTitle,
              description: notificationMessage,
              duration: 3000,
            });
          }
          
          // Refetch attendance data when changes occur
          refetchAttendance();
        }
      )
      .subscribe();

    // Set up automatic polling as backup (every 30 seconds)
    const pollInterval = setInterval(() => {
      refetchAttendance();
    }, 30000);

    return () => {
      // Cleanup subscription and interval
      channel.unsubscribe();
      clearInterval(pollInterval);
    };
  }, [refetchAttendance, toast]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refetchAttendance();
    setTimeout(() => setRefreshing(false), 1000);
  };

  const exportCurrentStatus = () => {
    // Create CSV content
    const headers = [
      'Employee Name',
      'Role', 
      'Status',
      'Sign In Time',
      'Sign Out Time',
      'Verification Method',
      'Location',
      'Late Status',
      'Late Time',
      'Total Hours',
      'Date'
    ];

    const csvData = liveStaff.map(staff => [
      staff.name,
      staff.role || 'Unknown',
      staff.status,
      staff.rawSignInTime ? new Date(staff.rawSignInTime).toLocaleString('en-US', {timeZone: 'Africa/Accra'}) : 'Not signed in',
      staff.attendance?.sign_out_time ? new Date(staff.attendance.sign_out_time).toLocaleString('en-US', {timeZone: 'Africa/Accra'}) : 'Not signed out',
      staff.method || 'None',
      staff.attendance?.location_lat && staff.attendance?.location_lng ? 
        `${staff.attendance.location_lat}, ${staff.attendance.location_lng}` : 'No location',
      staff.isLate ? 'Yes' : 'No',
      staff.lateTime || 'N/A',
      staff.attendance?.total_hours ? `${staff.attendance.total_hours.toFixed(2)} hours` : 'N/A',
      new Date().toLocaleDateString('en-US', {timeZone: 'Africa/Accra'})
    ]);

    // Add headers to data
    const csvContent = [headers, ...csvData]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `attendance_status_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Show success toast
    toast({
      title: 'Export Successful',
      description: 'Attendance status has been downloaded as CSV',
      duration: 3000,
    });
  };

  const getStatusBadge = (status: string, isLate: boolean = false) => {
    if (isLate) {
      return <Badge className="bg-orange-100 text-orange-800 border-orange-200"><Clock className="w-3 h-3 mr-1" />Late</Badge>;
    }
    
    switch (status) {
      case 'present':
        return <Badge className="bg-green-100 text-green-800 border-green-200"><CheckCircle className="w-3 h-3 mr-1" />Present</Badge>;
      case 'late':
        return <Badge className="bg-orange-100 text-orange-800 border-orange-200"><Clock className="w-3 h-3 mr-1" />Late</Badge>;
      case 'absent':
        return <Badge className="bg-gray-100 text-gray-800 border-gray-200"><XCircle className="w-3 h-3 mr-1" />Absent</Badge>;
      case 'exception':
        return <Badge className="bg-red-100 text-red-800 border-red-200"><AlertTriangle className="w-3 h-3 mr-1" />Exception</Badge>;
      default:
        return null;
    }
  };

  const getMethodIcon = (method: string | null | undefined) => {
    switch (method) {
      case 'gps':
        return <MapPin className="w-4 h-4 text-blue-600" />;
      case 'wifi':
        return <Wifi className="w-4 h-4 text-green-600" />;
      case 'qr':
        return <div className="w-4 h-4 border-2 border-purple-600 rounded-sm"></div>;
      default:
        return null;
    }
  };

  const formatTime = (timestamp: string | null | undefined) => {
    if (!timestamp) return '---';
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  // Check if employee is late (after 9:00 AM Ghana time)
  const isLate = (signInTime: string | null | undefined) => {
    if (!signInTime) return false;
    
    const signInDate = new Date(signInTime);
    const ghanaTime = new Date(signInDate.toLocaleString("en-US", {timeZone: "Africa/Accra"}));
    
    // Set expected start time (9:00 AM Ghana time)
    const expectedStartTime = new Date(ghanaTime);
    expectedStartTime.setHours(9, 0, 0, 0);
    
    return ghanaTime > expectedStartTime;
  };

  // Get late arrival time difference
  const getLateTime = (signInTime: string | null | undefined) => {
    if (!signInTime || !isLate(signInTime)) return null;
    
    const signInDate = new Date(signInTime);
    const ghanaTime = new Date(signInDate.toLocaleString("en-US", {timeZone: "Africa/Accra"}));
    
    const expectedStartTime = new Date(ghanaTime);
    expectedStartTime.setHours(9, 0, 0, 0);
    
    const diffMs = ghanaTime.getTime() - expectedStartTime.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    
    if (diffMinutes < 60) {
      return `${diffMinutes} minutes`;
    } else {
      const hours = Math.floor(diffMinutes / 60);
      const minutes = diffMinutes % 60;
      return `${hours}h ${minutes}m`;
    }
  };

  const getVerificationText = (method: string | null | undefined, hasLocation: boolean = false) => {
    switch (method) {
      case 'gps':
        return 'Verified - GPS Location';
      case 'manual':
        return hasLocation ? 'Manual - Location Captured' : 'Manual - No Location';
      case 'wifi':
        return 'Verified - WiFi';
      case 'qr':
        return 'Verified - QR Code';
      default:
        return 'Not signed in';
    }
  };

  const getLocationStatus = (attendance: any) => {
    if (!attendance) return null;
    
    const hasLocation = attendance.location_lat && attendance.location_lng;
    const isManual = attendance.verification_method === 'manual';
    
    if (isManual && !hasLocation) {
      return (
        <div className="flex items-center space-x-1 text-amber-600">
          <AlertTriangle className="w-3 h-3" />
          <span className="text-xs">No Location</span>
        </div>
      );
    }
    
    return null;
  };

  if (attendanceLoading || staffLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  // Create a comprehensive list including staff not signed in today
  const attendanceMap = new Map(records.map(record => [record.user_id, record]));
  const liveStaff = staff.map(staffMember => {
    const attendance = attendanceMap.get(staffMember.user_id);
    const hasLocation = attendance?.location_lat && attendance?.location_lng;
    const signInTime = attendance?.sign_in_time;
    const isLateArrival = isLate(signInTime);
    const lateTime = getLateTime(signInTime);
    
    return {
      id: staffMember.id,
      name: staffMember.full_name || 'Unknown',
      role: staffMember.role,
      status: attendance?.status || 'absent',
      signInTime: formatTime(signInTime),
      location: getVerificationText(attendance?.verification_method, !!hasLocation),
      avatar: "/placeholder.svg",
      method: attendance?.verification_method || null,
      attendance: attendance,
      hasLocationAnomaly: attendance?.verification_method === 'manual' && !hasLocation,
      isLate: isLateArrival,
      lateTime: lateTime,
      rawSignInTime: signInTime
    };
  });

  return (
    <div className="space-y-6">
      {/* Control Panel */}
      <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="text-lg">Live Attendance Monitor</CardTitle>
              <CardDescription className="flex items-center gap-2">
                Real-time staff presence tracking
                {/* Removed connection status badge */}
                {/* Removed live updates badge */}
              </CardDescription>
            </div>
            <Button 
              onClick={handleRefresh}
              disabled={refreshing}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* Live Staff Status */}
      <div className="grid gap-4">
        {liveStaff.length === 0 ? (
          <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
            <CardContent className="p-6">
              <div className="text-center">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No Staff Found</h3>
                <p className="text-gray-600 mb-4">
                  {staff.length === 0 
                    ? "No staff members found in the database. Please check if profiles exist."
                    : "No attendance records found for today. Staff may not have signed in yet."
                  }
                </p>
                <div className="text-sm text-gray-500">
                  <p>Staff Count: {staff.length}</p>
                  <p>Records Count: {records.length}</p>
                  <p>Date: {new Date().toLocaleDateString()}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          liveStaff.map((staff) => (
            <Card key={staff.id} className="bg-white/70 backdrop-blur-sm border-gray-200/50 hover:shadow-md transition-all duration-300">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={staff.avatar} alt={staff.name} />
                      <AvatarFallback className="bg-gradient-to-r from-blue-600 to-purple-600 text-white">
                        {staff.name.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="font-semibold text-gray-900">{staff.name}</h3>
                      <p className="text-sm text-gray-500">{staff.role}</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-6">
                    <div className="text-center">
                      <p className="text-sm font-medium text-gray-900">{staff.signInTime}</p>
                      <p className="text-xs text-gray-500">Sign-in time</p>
                      {staff.isLate && (
                        <p className="text-xs text-orange-600 font-medium">
                          Expected: 9:00 AM
                        </p>
                      )}
                    </div>

                    <div className="flex items-center space-x-2">
                      {getMethodIcon(staff.method)}
                      <div className="text-right">
                        <p className="text-sm text-gray-700">{staff.location}</p>
                        <p className="text-xs text-gray-500">Verification method</p>
                        {getLocationStatus(staff.attendance)}
                      </div>
                    </div>

                    <div className="flex flex-col items-end space-y-1">
                      {getStatusBadge(staff.status, staff.isLate)}
                      {staff.isLate && (
                        <Badge className="bg-orange-100 text-orange-800 border-orange-200 text-xs">
                          <Clock className="w-2 h-2 mr-1" />
                          Late: {staff.lateTime}
                        </Badge>
                      )}
                      {staff.hasLocationAnomaly && (
                        <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-xs">
                          <AlertTriangle className="w-2 h-2 mr-1" />
                          Location Issue
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Quick Actions */}
      <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
        <CardHeader>
          <CardTitle className="text-lg">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              View Exceptions
            </Button>
            <Button variant="outline" className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Late Arrivals Report
            </Button>
            <Button variant="outline" className="flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              Location Anomalies
            </Button>
            <Button 
              variant="outline" 
              className="flex items-center gap-2"
              onClick={exportCurrentStatus}
            >
              <RefreshCw className="w-4 h-4" />
              Export Current Status
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default LiveMonitoring;
