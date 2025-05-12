"use client";

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { 
  CheckCircle, 
  XCircle, 
  Search, 
  Filter, 
  UserPlus, 
  MoreHorizontal,
  Shield, 
  Ban,
  UserCog,
  Mail
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { Badge } from '@/components/ui/badge';

// Mock user data - in a real app this would come from your API
const MOCK_USERS = [
  {
    id: '1',
    name: 'Ali Rezaei',
    email: 'ali.rezaei@example.com',
    phone: '+98 912 345 6789',
    status: 'active',
    kycStatus: 'verified',
    role: 'user',
    lastLogin: '2023-05-12T09:45:00Z',
    createdAt: '2023-01-05T08:30:00Z'
  },
  {
    id: '2',
    name: 'Sara Mohammadi',
    email: 'sara.m@example.com',
    phone: '+98 935 687 1234',
    status: 'active',
    kycStatus: 'pending',
    role: 'user',
    lastLogin: '2023-05-10T14:20:00Z',
    createdAt: '2023-02-15T11:45:00Z'
  },
  {
    id: '3',
    name: 'Mohammad Ahmadi',
    email: 'mohammad.a@example.com',
    phone: '+98 901 234 5678',
    status: 'suspended',
    kycStatus: 'rejected',
    role: 'user',
    lastLogin: '2023-04-25T16:30:00Z',
    createdAt: '2023-01-20T09:15:00Z'
  },
  {
    id: '4',
    name: 'Zahra Karimi',
    email: 'zahra.k@example.com',
    phone: '+98 919 876 5432',
    status: 'active',
    kycStatus: 'verified',
    role: 'admin',
    lastLogin: '2023-05-11T10:10:00Z',
    createdAt: '2022-11-05T07:30:00Z'
  },
  {
    id: '5',
    name: 'Reza Hosseini',
    email: 'reza.h@example.com',
    phone: '+98 930 123 4567',
    status: 'inactive',
    kycStatus: 'not_submitted',
    role: 'user',
    lastLogin: '2023-04-01T11:25:00Z',
    createdAt: '2023-03-10T14:20:00Z'
  },
  {
    id: '6',
    name: 'Fatima Jafari',
    email: 'fatima.j@example.com',
    phone: '+98 912 987 6543',
    status: 'active',
    kycStatus: 'verified',
    role: 'user',
    lastLogin: '2023-05-09T17:40:00Z',
    createdAt: '2022-12-15T13:10:00Z'
  },
  {
    id: '7',
    name: 'Amir Rasooli',
    email: 'amir.r@example.com',
    phone: '+98 901 876 5432',
    status: 'active',
    kycStatus: 'pending',
    role: 'user',
    lastLogin: '2023-05-10T08:55:00Z',
    createdAt: '2023-02-25T10:05:00Z'
  },
  {
    id: '8',
    name: 'Maryam Najafi',
    email: 'maryam.n@example.com',
    phone: '+98 935 432 1098',
    status: 'active',
    kycStatus: 'verified',
    role: 'user',
    lastLogin: '2023-05-11T15:30:00Z',
    createdAt: '2023-03-05T09:40:00Z'
  }
];

export default function AdminUsersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [users, setUsers] = useState(MOCK_USERS);
  const [filteredUsers, setFilteredUsers] = useState(MOCK_USERS);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [kycFilter, setKycFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedUser, setSelectedUser] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  const usersPerPage = 5;
  
  // Apply filters
  useEffect(() => {
    setIsLoading(true);
    
    let result = [...users];
    
    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(user => 
        user.name.toLowerCase().includes(term) || 
        user.email.toLowerCase().includes(term) || 
        user.phone.includes(term)
      );
    }
    
    // Status filter
    if (statusFilter !== 'all') {
      result = result.filter(user => user.status === statusFilter);
    }
    
    // KYC filter
    if (kycFilter !== 'all') {
      result = result.filter(user => user.kycStatus === kycFilter);
    }
    
    setFilteredUsers(result);
    setCurrentPage(1);
    
    // Simulate API latency
    setTimeout(() => {
      setIsLoading(false);
    }, 300);
  }, [users, searchTerm, statusFilter, kycFilter]);

  // Calculate pagination
  const totalPages = Math.ceil(filteredUsers.length / usersPerPage);
  const indexOfLastUser = currentPage * usersPerPage;
  const indexOfFirstUser = indexOfLastUser - usersPerPage;
  const currentUsers = filteredUsers.slice(indexOfFirstUser, indexOfLastUser);
  
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  
  const getStatusBadge = (status) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-200">Active</Badge>;
      case 'inactive':
        return <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-200">Inactive</Badge>;
      case 'suspended':
        return <Badge className="bg-red-100 text-red-800 hover:bg-red-200">Suspended</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-200">{status}</Badge>;
    }
  };
  
  const getKycBadge = (kycStatus) => {
    switch (kycStatus) {
      case 'verified':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-200">Verified</Badge>;
      case 'pending':
        return <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-200">Pending</Badge>;
      case 'rejected':
        return <Badge className="bg-red-100 text-red-800 hover:bg-red-200">Rejected</Badge>;
      case 'not_submitted':
        return <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-200">Not Submitted</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-200">{kycStatus}</Badge>;
    }
  };
  
  const openUserDetails = (user) => {
    setSelectedUser(user);
    setIsDetailModalOpen(true);
  };
  
  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">User Management</h1>
        <Button>
          <UserPlus className="h-4 w-4 mr-2" />
          Add New User
        </Button>
      </div>
      
      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
              <Input
                type="text"
                placeholder="Search users..."
                className="pl-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Status Filter" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="suspended">Suspended</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Select value={kycFilter} onValueChange={setKycFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="KYC Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All KYC Statuses</SelectItem>
                  <SelectItem value="verified">Verified</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                  <SelectItem value="not_submitted">Not Submitted</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <Button variant="outline" className="flex items-center gap-2">
              <Filter className="h-4 w-4" />
              More Filters
            </Button>
          </div>
        </CardContent>
      </Card>
      
      {/* Users Table */}
      <Card>
        <CardHeader>
          <CardTitle>Users ({filteredUsers.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center items-center h-48">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No users found matching your filters
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3 font-medium">Name</th>
                    <th className="text-left p-3 font-medium">Contact</th>
                    <th className="text-left p-3 font-medium">Status</th>
                    <th className="text-left p-3 font-medium">KYC</th>
                    <th className="text-left p-3 font-medium">Last Login</th>
                    <th className="text-right p-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {currentUsers.map((user) => (
                    <tr key={user.id} className="border-b hover:bg-gray-50">
                      <td className="p-3">
                        <div className="font-medium">{user.name}</div>
                        <div className="text-sm text-gray-500">
                          {user.role === 'admin' && (
                            <span className="inline-flex items-center mr-1">
                              <Shield className="h-3 w-3 text-blue-600 mr-1" />
                              Admin
                            </span>
                          )}
                          Joined {new Date(user.createdAt).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="p-3">
                        <div>{user.email}</div>
                        <div className="text-sm text-gray-500">{user.phone}</div>
                      </td>
                      <td className="p-3">
                        {getStatusBadge(user.status)}
                      </td>
                      <td className="p-3">
                        {getKycBadge(user.kycStatus)}
                      </td>
                      <td className="p-3">
                        <div className="text-sm">{formatDate(user.lastLogin)}</div>
                      </td>
                      <td className="p-3 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => openUserDetails(user)}>
                              <UserCog className="h-4 w-4 mr-2" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Mail className="h-4 w-4 mr-2" />
                              Send Message
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {user.status === 'active' ? (
                              <DropdownMenuItem className="text-amber-600">
                                <Ban className="h-4 w-4 mr-2" />
                                Suspend User
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem className="text-green-600">
                                <CheckCircle className="h-4 w-4 mr-2" />
                                Activate User
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem className="text-red-600">
                              <XCircle className="h-4 w-4 mr-2" />
                              Delete User
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          
          {/* Pagination */}
          {filteredUsers.length > 0 && (
            <Pagination className="mt-6">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious 
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                  />
                </PaginationItem>
                
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(page => {
                    // Show the first page, last page, and pages around current page
                    return page === 1 || 
                           page === totalPages || 
                           (page >= currentPage - 1 && page <= currentPage + 1);
                  })
                  .map((page, index, array) => {
                    // Show ellipsis when there are gaps
                    if (index > 0 && array[index - 1] !== page - 1) {
                      return (
                        <PaginationItem key={`ellipsis-${page}`}>
                          <PaginationEllipsis />
                        </PaginationItem>
                      );
                    }
                    
                    return (
                      <PaginationItem key={page}>
                        <PaginationLink
                          isActive={page === currentPage}
                          onClick={() => setCurrentPage(page)}
                        >
                          {page}
                        </PaginationLink>
                      </PaginationItem>
                    );
                  })}
                
                <PaginationItem>
                  <PaginationNext 
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages || totalPages === 0}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          )}
        </CardContent>
      </Card>
      
      {/* User Detail Modal */}
      <Dialog open={isDetailModalOpen} onOpenChange={setIsDetailModalOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>User Details</DialogTitle>
            <DialogDescription>
              Detailed information about the selected user
            </DialogDescription>
          </DialogHeader>
          
          {selectedUser && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
              <div>
                <h3 className="text-lg font-medium mb-4">Personal Information</h3>
                <div className="space-y-3">
                  <div>
                    <div className="text-sm text-gray-500">Full Name</div>
                    <div className="font-medium">{selectedUser.name}</div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">Email</div>
                    <div className="font-medium">{selectedUser.email}</div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">Phone</div>
                    <div className="font-medium">{selectedUser.phone}</div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">Account Created</div>
                    <div className="font-medium">{formatDate(selectedUser.createdAt)}</div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">Last Login</div>
                    <div className="font-medium">{formatDate(selectedUser.lastLogin)}</div>
                  </div>
                </div>
              </div>
              
              <div>
                <h3 className="text-lg font-medium mb-4">Account Status</h3>
                <div className="space-y-3">
                  <div>
                    <div className="text-sm text-gray-500">Account Status</div>
                    <div className="font-medium">{getStatusBadge(selectedUser.status)}</div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">KYC Status</div>
                    <div className="font-medium">{getKycBadge(selectedUser.kycStatus)}</div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">Role</div>
                    <div className="font-medium capitalize">{selectedUser.role}</div>
                  </div>
                </div>
                
                <h3 className="text-lg font-medium mt-6 mb-4">Quick Actions</h3>
                <div className="space-y-2">
                  <Button variant="outline" className="w-full justify-start">
                    <UserCog className="h-4 w-4 mr-2" />
                    Edit User Profile
                  </Button>
                  <Button variant="outline" className="w-full justify-start">
                    <Mail className="h-4 w-4 mr-2" />
                    Send Email
                  </Button>
                  {selectedUser.status === 'active' ? (
                    <Button variant="outline" className="w-full justify-start text-amber-600">
                      <Ban className="h-4 w-4 mr-2" />
                      Suspend User
                    </Button>
                  ) : (
                    <Button variant="outline" className="w-full justify-start text-green-600">
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Activate User
                    </Button>
                  )}
                  <Button variant="outline" className="w-full justify-start text-red-600">
                    <XCircle className="h-4 w-4 mr-2" />
                    Delete User
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
} 