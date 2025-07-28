
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, UserPlus, Filter, Download, MoreVertical } from 'lucide-react';

const StaffList = () => {
  const [searchTerm, setSearchTerm] = useState('');

  const staffMembers = [
    {
      id: 1,
      name: "Kwame Asante",
      email: "kwame@kumasihive.com",
      role: "Senior Developer",
      department: "Technology",
      joinDate: "2023-01-15",
      status: "active",
      todayStatus: "present",
      signInTime: "08:45 AM",
      totalHours: "7.5h"
    },
    {
      id: 2,
      name: "Ama Osei",
      email: "ama@kumasihive.com",
      role: "Project Manager",
      department: "Operations",
      joinDate: "2022-11-08",
      status: "active",
      todayStatus: "present",
      signInTime: "08:30 AM",
      totalHours: "8.0h"
    },
    {
      id: 3,
      name: "Kofi Mensah",
      email: "kofi@kumasihive.com",
      role: "UI/UX Designer",
      department: "Design",
      joinDate: "2023-03-22",
      status: "active",
      todayStatus: "late",
      signInTime: "09:15 AM",
      totalHours: "6.5h"
    },
    {
      id: 4,
      name: "Akosua Frimpong",
      email: "akosua@kumasihive.com",
      role: "Marketing Lead",
      department: "Marketing",
      joinDate: "2022-08-10",
      status: "active",
      todayStatus: "absent",
      signInTime: "---",
      totalHours: "0h"
    },
    {
      id: 5,
      name: "Yaw Boateng",
      email: "yaw@kumasihive.com",
      role: "Backend Developer",
      department: "Technology",
      joinDate: "2023-05-01",
      status: "active",
      todayStatus: "present",
      signInTime: "08:50 AM",
      totalHours: "7.8h"
    }
  ];

  const filteredStaff = staffMembers.filter(staff =>
    staff.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    staff.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    staff.role.toLowerCase().includes(searchTerm.toLowerCase()) ||
    staff.department.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'present':
        return <Badge className="bg-green-100 text-green-800 border-green-200">Present</Badge>;
      case 'late':
        return <Badge className="bg-orange-100 text-orange-800 border-orange-200">Late</Badge>;
      case 'absent':
        return <Badge className="bg-red-100 text-red-800 border-red-200">Absent</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-800 border-gray-200">Unknown</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header and Controls */}
      <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="text-lg">Staff Management</CardTitle>
              <CardDescription>Manage employee profiles and attendance settings</CardDescription>
            </div>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <UserPlus className="w-4 h-4 mr-2" />
              Add New Staff
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search staff by name, email, role, or department..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex gap-2">
              <Button variant="outline">
                <Filter className="w-4 h-4 mr-2" />
                Filter
              </Button>
              <Button variant="outline">
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Staff Table */}
      <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-gray-200/50">
                  <TableHead>Staff Member</TableHead>
                  <TableHead>Role & Department</TableHead>
                  <TableHead>Today's Status</TableHead>
                  <TableHead>Sign-in Time</TableHead>
                  <TableHead>Hours Logged</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStaff.map((staff) => (
                  <TableRow key={staff.id} className="border-gray-200/50 hover:bg-gray-50/50">
                    <TableCell>
                      <div className="flex items-center space-x-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src="/placeholder.svg" alt={staff.name} />
                          <AvatarFallback className="bg-gradient-to-r from-blue-600 to-purple-600 text-white">
                            {staff.name.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-gray-900">{staff.name}</p>
                          <p className="text-sm text-gray-500">{staff.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium text-gray-900">{staff.role}</p>
                        <p className="text-sm text-gray-500">{staff.department}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(staff.todayStatus)}
                    </TableCell>
                    <TableCell>
                      <span className={staff.signInTime === '---' ? 'text-gray-400' : 'text-gray-900'}>
                        {staff.signInTime}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium">{staff.totalHours}</span>
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm">
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-600">5</div>
            <p className="text-sm text-gray-500">Total Staff</p>
          </CardContent>
        </Card>
        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-green-600">3</div>
            <p className="text-sm text-gray-500">Present Today</p>
          </CardContent>
        </Card>
        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-orange-600">1</div>
            <p className="text-sm text-gray-500">Late Arrivals</p>
          </CardContent>
        </Card>
        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-red-600">1</div>
            <p className="text-sm text-gray-500">Absent Today</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default StaffList;
