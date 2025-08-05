
import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Download, RefreshCw, Clock, MapPin, CheckCircle, XCircle, AlertTriangle, Users } from 'lucide-react';
import { useAttendance } from '@/hooks/useAttendance';
import { useStaff } from '@/hooks/useStaff';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

const LiveMonitoring = () => {
  const { records, refetch, loading: attendanceLoading, error: attendanceError } = useAttendance();
  const { staff, loading: staffLoading, error: staffError } = useStaff();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  // Get staff names for display
  const getStaffName = (userId: string) => {
    const staffMember = staff?.find(s => s.user_id === userId);
    return staffMember?.full_name || 'Unknown User';
  };

  const handleRefresh = async () => {
    setLoading(true);
    try {
      await refetch();
      toast({
        title: "Data Refreshed",
        description: "Attendance data has been updated",
      });
    } catch (error) {
      console.error('Refresh error:', error);
      toast({
        title: "Refresh Failed",
        description: error instanceof Error ? error.message : "Failed to refresh attendance data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = async () => {
    setLoading(true);
    try {
      // Force refetch both staff and attendance data
      await Promise.all([
        refetch(),
        // You might need to add a refetch function to useStaff hook
      ]);
      toast({
        title: "Retry Successful",
        description: "Data has been reloaded",
      });
    } catch (error) {
      console.error('Retry error:', error);
      toast({
        title: "Retry Failed",
        description: error instanceof Error ? error.message : "Failed to reload data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = () => {
    if (!records || records.length === 0) {
      toast({
        title: "No Data",
        description: "No attendance data to export",
        variant: "destructive",
      });
      return;
    }

    const headers = ['Name', 'Date', 'Sign In', 'Sign Out', 'Status', 'Total Hours'];
    const csvData = records.map(record => [
      getStaffName(record.user_id),
      new Date(record.date).toLocaleDateString(),
      record.sign_in_time ? new Date(record.sign_in_time).toLocaleTimeString() : '-',
      record.sign_out_time ? new Date(record.sign_out_time).toLocaleTimeString() : '-',
      record.status || 'Unknown',
      record.total_hours ? `${record.total_hours.toFixed(2)}h` : '-'
    ]);

    const csvContent = [headers, ...csvData]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    toast({
      title: "Export Successful",
      description: "Attendance data has been exported to CSV",
    });
  };

  return (
    <div className="w-full max-w-full space-y-6 p-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex-1 min-w-0">
          <h2 className="text-2xl font-bold text-gray-900 truncate">Live Monitoring</h2>
          <p className="text-gray-600 truncate">Real-time attendance tracking and status</p>
        </div>
        <div className="flex flex-wrap gap-2 flex-shrink-0">
          <Button onClick={handleRefresh} disabled={loading} variant="outline" size="sm">
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button onClick={exportToCSV} variant="outline" size="sm">
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
          <Button 
            onClick={async () => {
              try {
                const { data, error } = await supabase.from('attendance').select('count').limit(1);
                console.log('Connection test:', { data, error });
                toast({
                  title: error ? "Connection Failed" : "Connection OK",
                  description: error ? error.message : "Database connection is working",
                  variant: error ? "destructive" : "default",
                });
              } catch (err) {
                console.error('Connection test error:', err);
                toast({
                  title: "Connection Failed",
                  description: err instanceof Error ? err.message : "Failed to test connection",
                  variant: "destructive",
                });
              }
            }} 
            variant="outline" 
            size="sm"
          >
            Test Connection
          </Button>
        </div>
      </div>

      {/* Loading State */}
      {(staffLoading || attendanceLoading) && (
        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
          <CardContent className="p-6">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-500">Loading attendance data...</p>
            </div>
          </CardContent>
        </Card>
      )}



      {/* Error State */}
      {(staffError || attendanceError) && (
        <Card className="bg-red-50/70 backdrop-blur-sm border-red-200/50">
          <CardContent className="p-6">
            <div className="text-center">
              <AlertTriangle className="w-8 h-8 text-red-600 mx-auto mb-4" />
              <p className="text-red-600 font-medium">Error Loading Data</p>
              <p className="text-red-500 text-sm mt-2 mb-4">
                {staffError || attendanceError}
              </p>
              <Button 
                onClick={handleRetry} 
                disabled={loading} 
                variant="outline" 
                size="sm"
                className="bg-white hover:bg-gray-50"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Retry
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* No Data State */}
      {!staffLoading && !attendanceLoading && (!staff || staff.length === 0) && (
        <Card className="bg-yellow-50/70 backdrop-blur-sm border-yellow-200/50">
          <CardContent className="p-6">
            <div className="text-center">
              <Users className="w-8 h-8 text-yellow-600 mx-auto mb-4" />
              <p className="text-yellow-600 font-medium">No Staff Found</p>
              <p className="text-yellow-500 text-sm mt-2">
                No staff members have been created yet. Create staff accounts in the Staff Management tab.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Attendance Table */}
      {!staffLoading && !attendanceLoading && staff && staff.length > 0 && records && (
        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
          <CardHeader>
            <CardTitle>Today's Attendance</CardTitle>
            <CardDescription>
              Real-time status of all staff members
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <div className="min-w-full">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[150px]">Staff Member</TableHead>
                    <TableHead className="min-w-[100px]">Status</TableHead>
                    <TableHead className="min-w-[120px]">Sign In</TableHead>
                    <TableHead className="min-w-[120px]">Sign Out</TableHead>
                    <TableHead className="min-w-[100px]">Total Hours</TableHead>
                    <TableHead className="min-w-[150px]">Location</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {staff.map((staffMember) => {
                    const todayRecord = records.find(r => r.user_id === staffMember.user_id);
                    return (
                      <TableRow key={staffMember.id}>
                        <TableCell className="font-medium">
                          <div className="truncate max-w-[140px]" title={staffMember.full_name}>
                            {staffMember.full_name}
                          </div>
                        </TableCell>
                        <TableCell>
                          {todayRecord ? (
                            <Badge variant={todayRecord.sign_out_time ? "secondary" : "default"}>
                              {todayRecord.sign_out_time ? "Signed Out" : "Present"}
                            </Badge>
                          ) : (
                            <Badge variant="outline">Not Signed In</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {todayRecord?.sign_in_time ? (
                            <div className="flex items-center space-x-2">
                              <Clock className="w-4 h-4 text-green-600 flex-shrink-0" />
                              <span className="text-sm">{new Date(todayRecord.sign_in_time).toLocaleTimeString()}</span>
                            </div>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {todayRecord?.sign_out_time ? (
                            <div className="flex items-center space-x-2">
                              <Clock className="w-4 h-4 text-red-600 flex-shrink-0" />
                              <span className="text-sm">{new Date(todayRecord.sign_out_time).toLocaleTimeString()}</span>
                            </div>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {todayRecord?.total_hours ? (
                            <span className="font-medium text-sm">{todayRecord.total_hours.toFixed(2)}h</span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {todayRecord?.location_lat && todayRecord?.location_lng ? (
                            <div className="flex items-center space-x-2">
                              <MapPin className="w-4 h-4 text-blue-600 flex-shrink-0" />
                              <span className="text-xs truncate max-w-[120px]" title={`${todayRecord.location_lat.toFixed(4)}, ${todayRecord.location_lng.toFixed(4)}`}>
                                {todayRecord.location_lat.toFixed(4)}, {todayRecord.location_lng.toFixed(4)}
                              </span>
                            </div>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default LiveMonitoring;
