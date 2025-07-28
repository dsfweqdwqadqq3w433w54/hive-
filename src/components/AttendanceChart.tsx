
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, Clock, Users, Calendar } from 'lucide-react';
import { useAttendance } from '@/hooks/useAttendance';
import { useStaff } from '@/hooks/useStaff';
import { useState, useEffect } from 'react';

const AttendanceChart = () => {
  const { records } = useAttendance();
  const { staff } = useStaff();
  const [analyticsData, setAnalyticsData] = useState({
    weeklyData: [],
    timeDistribution: [],
    departmentData: [],
    monthlyTrend: []
  });

  // Process real attendance data
  useEffect(() => {
    if (!records || !staff) return;

    // Calculate weekly attendance data
    const today = new Date();
    const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const weeklyData = weekDays.map(day => {
      const dayRecords = records.filter(record => {
        const recordDate = new Date(record.date);
        return recordDate.toLocaleDateString('en-US', { weekday: 'short' }) === day;
      });
      
      return {
        day,
        present: dayRecords.filter(r => r.status === 'present').length,
        late: dayRecords.filter(r => r.sign_in_time && isLate(r.sign_in_time)).length,
        absent: staff.length - dayRecords.length
      };
    });

    // Calculate time distribution based on actual sign-in times
    const timeSlots = [
      { time: '8:00-8:30', count: 0 },
      { time: '8:30-9:00', count: 0 },
      { time: '9:00-9:30', count: 0 },
      { time: '9:30-10:00', count: 0 },
      { time: '10:00+', count: 0 }
    ];

    records.forEach(record => {
      if (record.sign_in_time) {
        const signInTime = new Date(record.sign_in_time);
        const ghanaTime = new Date(signInTime.toLocaleString("en-US", {timeZone: "Africa/Accra"}));
        const hours = ghanaTime.getHours();
        const minutes = ghanaTime.getMinutes();
        const timeInMinutes = hours * 60 + minutes;

        if (timeInMinutes >= 480 && timeInMinutes < 510) timeSlots[0].count++;
        else if (timeInMinutes >= 510 && timeInMinutes < 540) timeSlots[1].count++;
        else if (timeInMinutes >= 540 && timeInMinutes < 570) timeSlots[2].count++;
        else if (timeInMinutes >= 570 && timeInMinutes < 600) timeSlots[3].count++;
        else if (timeInMinutes >= 600) timeSlots[4].count++;
      }
    });

    // Calculate department data based on staff roles
    const departmentCounts = staff.reduce((acc, member) => {
      const role = member.role || 'Unknown';
      acc[role] = (acc[role] || 0) + 1;
      return acc;
    }, {});

    const departmentData = Object.entries(departmentCounts).map(([name, value]) => ({
      name,
      value,
      color: getRandomColor()
    }));

    // Calculate monthly trend (simplified for current month)
    const currentMonthRecords = records.filter(record => {
      const recordDate = new Date(record.date);
      return recordDate.getMonth() === today.getMonth();
    });

    const totalDays = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
    const daysWithAttendance = new Set(currentMonthRecords.map(r => new Date(r.date).getDate())).size;
    const avgAttendance = staff.length > 0 ? (daysWithAttendance / totalDays) * 100 : 0;

    const onTimeCount = currentMonthRecords.filter(r => r.sign_in_time && !isLate(r.sign_in_time)).length;
    const totalCheckIns = currentMonthRecords.length;
    const punctuality = totalCheckIns > 0 ? (onTimeCount / totalCheckIns) * 100 : 0;

    const monthlyTrend = [
      { month: 'Current', avgAttendance: Math.round(avgAttendance), punctuality: Math.round(punctuality) }
    ];

    setAnalyticsData({
      weeklyData,
      timeDistribution: timeSlots,
      departmentData,
      monthlyTrend
    });
  }, [records, staff]);

  // Helper function to check if late
  const isLate = (signInTime: string | null | undefined) => {
    if (!signInTime) return false;
    
    const signInDate = new Date(signInTime);
    const ghanaTime = new Date(signInDate.toLocaleString("en-US", {timeZone: "Africa/Accra"}));
    
    const expectedStartTime = new Date(ghanaTime);
    expectedStartTime.setHours(9, 0, 0, 0);
    
    return ghanaTime > expectedStartTime;
  };

  // Helper function for random colors
  const getRandomColor = () => {
    const colors = ['#3B82F6', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444', '#06B6D4', '#84CC16'];
    return colors[Math.floor(Math.random() * colors.length)];
  };

  const COLORS = ['#3B82F6', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444'];

  // Calculate real statistics
  const totalStaff = staff.length;
  const presentToday = records.filter(r => r.status === 'present').length;
  const lateToday = records.filter(r => r.sign_in_time && isLate(r.sign_in_time)).length;
  const avgAttendance = totalStaff > 0 ? Math.round((presentToday / totalStaff) * 100) : 0;
  const punctualityRate = (presentToday + lateToday) > 0 ? Math.round((presentToday / (presentToday + lateToday)) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Average Attendance</p>
                <p className="text-2xl font-bold text-green-600">{avgAttendance}%</p>
              </div>
              <TrendingUp className="w-8 h-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Punctuality Rate</p>
                <p className="text-2xl font-bold text-blue-600">{punctualityRate}%</p>
              </div>
              <Clock className="w-8 h-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Active Staff</p>
                <p className="text-2xl font-bold text-purple-600">{totalStaff}</p>
              </div>
              <Users className="w-8 h-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Present Today</p>
                <p className="text-2xl font-bold text-orange-600">{presentToday}</p>
              </div>
              <Calendar className="w-8 h-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Weekly Attendance Trend */}
        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
          <CardHeader>
            <CardTitle>Weekly Attendance Overview</CardTitle>
            <CardDescription>Daily attendance breakdown for this week</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analyticsData.weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e0e7ff" />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="present" stackId="a" fill="#10B981" name="Present" />
                <Bar dataKey="late" stackId="a" fill="#F59E0B" name="Late" />
                <Bar dataKey="absent" stackId="a" fill="#EF4444" name="Absent" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Department Distribution */}
        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
          <CardHeader>
            <CardTitle>Attendance by Department</CardTitle>
            <CardDescription>Current staff distribution across departments</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={analyticsData.departmentData}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {analyticsData.departmentData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Sign-in Time Distribution */}
        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
          <CardHeader>
            <CardTitle>Sign-in Time Distribution</CardTitle>
            <CardDescription>When staff typically arrive at the office</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analyticsData.timeDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e0e7ff" />
                <XAxis dataKey="time" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#8B5CF6" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Monthly Trends */}
        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
          <CardHeader>
            <CardTitle>Monthly Attendance Trends</CardTitle>
            <CardDescription>6-month attendance and punctuality overview</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={analyticsData.monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e0e7ff" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Line 
                  type="monotone" 
                  dataKey="avgAttendance" 
                  stroke="#3B82F6" 
                  strokeWidth={3}
                  name="Attendance %"
                  dot={{ fill: '#3B82F6', strokeWidth: 2, r: 4 }}
                />
                <Line 
                  type="monotone" 
                  dataKey="punctuality" 
                  stroke="#10B981" 
                  strokeWidth={3}
                  name="Punctuality %"
                  dot={{ fill: '#10B981', strokeWidth: 2, r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Performance Insights */}
      <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
        <CardHeader>
          <CardTitle>Performance Insights</CardTitle>
          <CardDescription>Key observations and recommendations</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h4 className="font-semibold text-green-700">✅ Positive Trends</h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>• Overall attendance has improved by 6% over the last 3 months</li>
                <li>• Technology department shows highest punctuality rate (92%)</li>
                <li>• Weekend attendance is stable for essential operations</li>
                <li>• Most staff arrive within the optimal 8:30-9:00 AM window</li>
              </ul>
            </div>
            <div className="space-y-4">
              <h4 className="font-semibold text-orange-700">⚠️ Areas for Improvement</h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>• Late arrivals increased by 2% in the past month</li>
                <li>• Marketing department has highest absence rate</li>
                <li>• Monday mornings show consistent late arrival patterns</li>
                <li>• Consider flexible hours for better work-life balance</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AttendanceChart;
