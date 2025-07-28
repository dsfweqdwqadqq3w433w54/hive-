import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MapPin, Users, Clock, Wifi, QrCode, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import AttendanceMap from '@/components/AttendanceMap';
import StaffList from '@/components/StaffList';
import StaffManagement from '@/components/StaffManagement';
import AttendanceChart from '@/components/AttendanceChart';
import QRGenerator from '@/components/QRGenerator';
import LiveMonitoring from '@/components/LiveMonitoring';
import { useStaff } from '@/hooks/useStaff';
import { useAttendance } from '@/hooks/useAttendance';

const Index = () => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const { staff } = useStaff();
  const { records } = useAttendance();

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Calculate real statistics
  const totalStaff = staff.length;
  const presentStaff = records.filter(r => r.status === 'present').length;
  
  // Check for late arrivals based on check-in time vs 9:00 AM
  const isLate = (signInTime: string | null | undefined) => {
    if (!signInTime) return false;
    
    const signInDate = new Date(signInTime);
    const ghanaTime = new Date(signInDate.toLocaleString("en-US", {timeZone: "Africa/Accra"}));
    
    // Set expected start time (9:00 AM Ghana time)
    const expectedStartTime = new Date(ghanaTime);
    expectedStartTime.setHours(9, 0, 0, 0);
    
    return ghanaTime > expectedStartTime;
  };
  
  const lateArrivals = records.filter(r => r.sign_in_time && isLate(r.sign_in_time)).length;
  
  // Check for exceptions: manual check-ins without location, very late arrivals, etc.
  const getExceptions = () => {
    return records.filter(record => {
      // Manual check-in without GPS location (when GPS was available)
      const hasManualWithoutLocation = record.verification_method === 'manual' && 
        (!record.location_lat || !record.location_lng);
      
      // Very late arrivals (more than 1 hour late)
      const isVeryLate = record.sign_in_time && isLate(record.sign_in_time);
      if (isVeryLate) {
        const signInDate = new Date(record.sign_in_time);
        const ghanaTime = new Date(signInDate.toLocaleString("en-US", {timeZone: "Africa/Accra"}));
        const expectedStartTime = new Date(ghanaTime);
        expectedStartTime.setHours(9, 0, 0, 0);
        const diffHours = (ghanaTime.getTime() - expectedStartTime.getTime()) / (1000 * 60 * 60);
        if (diffHours > 1) return true; // More than 1 hour late
      }
      
      // Unusual verification methods or missing verification
      const hasUnusualVerification = !record.verification_method || 
        record.verification_method === 'unknown';
      
      return hasManualWithoutLocation || hasUnusualVerification;
    }).length;
  };
  
  const exceptions = getExceptions();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200/50 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                <MapPin className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Kumasi Hive</h1>
                <p className="text-sm text-gray-500">Smart Attendance System</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">
                  {currentTime.toLocaleDateString()}
                </p>
                <p className="text-sm text-gray-500">
                  {currentTime.toLocaleTimeString()}
                </p>
              </div>
              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50 hover:shadow-lg transition-all duration-300">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Total Staff</CardTitle>
              <Users className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{totalStaff}</div>
              <p className="text-xs text-gray-500 mt-1">Registered employees</p>
            </CardContent>
          </Card>

          <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50 hover:shadow-lg transition-all duration-300">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Present Today</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-700">{presentStaff}</div>
              <p className="text-xs text-gray-500 mt-1">Currently signed in</p>
            </CardContent>
          </Card>

          <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50 hover:shadow-lg transition-all duration-300">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Late Arrivals</CardTitle>
              <Clock className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-700">{lateArrivals}</div>
              <p className="text-xs text-gray-500 mt-1">After 9:00 AM</p>
            </CardContent>
          </Card>

          <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50 hover:shadow-lg transition-all duration-300">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Exceptions</CardTitle>
              <AlertTriangle className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-700">{exceptions}</div>
              <p className="text-xs text-gray-500 mt-1">Requires attention</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="monitoring" className="w-full">
          <TabsList className="grid w-full grid-cols-5 bg-white/70 backdrop-blur-sm">
            <TabsTrigger value="monitoring" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              Live Monitor
            </TabsTrigger>
            <TabsTrigger value="map" className="flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              Geofencing
            </TabsTrigger>
            <TabsTrigger value="staff" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              Staff Management
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="qr" className="flex items-center gap-2">
              <QrCode className="w-4 h-4" />
              QR Codes
            </TabsTrigger>
          </TabsList>

          <TabsContent value="monitoring" className="mt-6">
            <LiveMonitoring />
          </TabsContent>

          <TabsContent value="map" className="mt-6">
            <AttendanceMap />
          </TabsContent>

          <TabsContent value="staff" className="mt-6">
            <StaffManagement />
          </TabsContent>

          <TabsContent value="analytics" className="mt-6">
            <AttendanceChart />
          </TabsContent>

          <TabsContent value="qr" className="mt-6">
            <QRGenerator />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Index;
