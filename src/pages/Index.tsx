import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MapPin, Users, Clock, Wifi, QrCode, AlertTriangle, CheckCircle, XCircle, Menu, X } from 'lucide-react';
import AttendanceMap from '@/components/AttendanceMap';
import StaffList from '@/components/StaffList';
import StaffManagement from '@/components/StaffManagement';
import AttendanceChart from '@/components/AttendanceChart';
import QRGenerator from '@/components/QRGenerator';
import LiveMonitoring from '@/components/LiveMonitoring';
import { useStaff } from '@/hooks/useStaff';
import { useAttendance } from '@/hooks/useAttendance';

const Index = () => {
  const { staff, loading: staffLoading, error: staffError } = useStaff();
  const { records, loading: attendanceLoading, error: attendanceError } = useAttendance();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('live-monitoring');

  // Calculate statistics
  const presentStaff = records?.filter(a => a.sign_in_time && !a.sign_out_time).length || 0;
  const lateArrivals = records?.filter(a => {
    if (!a.sign_in_time) return false;
    const signInTime = new Date(a.sign_in_time);
    const nineAM = new Date(signInTime);
    nineAM.setHours(9, 0, 0, 0);
    return signInTime > nineAM;
  }).length || 0;
  const exceptions = records?.filter(a => a.status === 'exception').length || 0;

  // Show loading state if any data is still loading
  if (staffLoading || attendanceLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-6"></div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Loading Dashboard</h2>
          <p className="text-gray-600">Preparing your data...</p>
        </div>
      </div>
    );
  }

  // Show error state if there are errors
  if (staffError || attendanceError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="w-16 h-16 text-red-600 mx-auto mb-6" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Error Loading Data</h2>
          <p className="text-gray-600 mb-4">
            {staffError || attendanceError}
          </p>
          <Button 
            onClick={() => window.location.reload()} 
            className="bg-blue-600 hover:bg-blue-700"
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200/50 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center py-4 space-y-4 sm:space-y-0">
            <div className="flex items-center space-x-4">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                <Users className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Admin Dashboard</h1>
                <p className="text-sm text-gray-500">Manage your team and monitor attendance</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Badge className="bg-green-100 text-green-800">Active</Badge>
              <span className="text-sm text-gray-500">Real-time monitoring</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Statistics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50 hover:shadow-lg transition-all duration-300">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Total Staff</CardTitle>
              <Users className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-700">{staff?.length || 0}</div>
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

        {/* Tabs */}
        <div className="space-y-6">
          {/* Mobile Menu Button */}
          <div className="lg:hidden">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="flex items-center gap-2"
            >
              {isMobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              {isMobileMenuOpen ? 'Close Menu' : 'Menu'}
            </Button>
          </div>

          {/* Mobile Menu */}
          {isMobileMenuOpen && (
            <div className="lg:hidden">
              <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
                <CardContent className="p-4">
                  <div className="space-y-2">
                    <Button
                      variant={activeTab === 'live-monitoring' ? 'default' : 'outline'}
                      className="w-full justify-start"
                      onClick={() => {
                        setActiveTab('live-monitoring');
                        setIsMobileMenuOpen(false);
                      }}
                    >
                      <Users className="w-4 h-4 mr-2" />
                      Live Monitor
                    </Button>
                    <Button
                      variant={activeTab === 'geofencing' ? 'default' : 'outline'}
                      className="w-full justify-start"
                      onClick={() => {
                        setActiveTab('geofencing');
                        setIsMobileMenuOpen(false);
                      }}
                    >
                      <MapPin className="w-4 h-4 mr-2" />
                      Geofencing
                    </Button>
                    <Button
                      variant={activeTab === 'staff-management' ? 'default' : 'outline'}
                      className="w-full justify-start"
                      onClick={() => {
                        setActiveTab('staff-management');
                        setIsMobileMenuOpen(false);
                      }}
                    >
                      <Users className="w-4 h-4 mr-2" />
                      Staff Management
                    </Button>
                    <Button
                      variant={activeTab === 'analytics' ? 'default' : 'outline'}
                      className="w-full justify-start"
                      onClick={() => {
                        setActiveTab('analytics');
                        setIsMobileMenuOpen(false);
                      }}
                    >
                      <Clock className="w-4 h-4 mr-2" />
                      Analytics
                    </Button>
                    <Button
                      variant={activeTab === 'qr-codes' ? 'default' : 'outline'}
                      className="w-full justify-start"
                      onClick={() => {
                        setActiveTab('qr-codes');
                        setIsMobileMenuOpen(false);
                      }}
                    >
                      <QrCode className="w-4 h-4 mr-2" />
                      QR Codes
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Desktop Tabs */}
          <div className="hidden lg:block">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
              <TabsList className="grid w-full grid-cols-5">
                <TabsTrigger value="live-monitoring">Live Monitor</TabsTrigger>
                <TabsTrigger value="geofencing">Geofencing</TabsTrigger>
                <TabsTrigger value="staff-management">Staff Management</TabsTrigger>
                <TabsTrigger value="analytics">Analytics</TabsTrigger>
                <TabsTrigger value="qr-codes">QR Codes</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* Content Sections */}
          <div className="space-y-6">
            {/* Live Monitor */}
            {activeTab === 'live-monitoring' && (
              <div className="space-y-4">
                <LiveMonitoring />
              </div>
            )}

            {/* Geofencing */}
            {activeTab === 'geofencing' && (
              <div className="space-y-4">
                <AttendanceMap />
              </div>
            )}

            {/* Staff Management */}
            {activeTab === 'staff-management' && (
              <div className="space-y-4">
                <StaffManagement />
              </div>
            )}

            {/* Analytics */}
            {activeTab === 'analytics' && (
              <div className="space-y-4">
                <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
                  <CardHeader>
                    <CardTitle>Attendance Chart</CardTitle>
                    <CardDescription>Visualize attendance patterns</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <AttendanceChart />
                  </CardContent>
                </Card>
              </div>
            )}

            {/* QR Codes */}
            {activeTab === 'qr-codes' && (
              <div className="space-y-4">
                <QRGenerator />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
