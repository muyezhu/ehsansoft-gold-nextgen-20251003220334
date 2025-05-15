'use client';

import React, { useState, useEffect } from 'react';
import { 
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  AlertCircle, 
  CheckCircle, 
  Search, 
  Shield, 
  Clock, 
  Flag, 
  Eye, 
  RefreshCw, 
  Filter, 
  MessageSquare, 
  XCircle,
  Loader2,
  User,
  FileText,
  Mail,
  Star,
  File
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useToast } from '@/components/ui/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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

// Enums for moderation
enum ContentType {
  COMMENT = 'comment',
  POST = 'post',
  PROFILE = 'profile',
  MESSAGE = 'message',
  REVIEW = 'review',
}

enum PriorityLevel {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

enum ModerationStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  FLAGGED = 'flagged',
  UNDER_REVIEW = 'under_review',
}

enum ModerationReason {
  SPAM = 'spam',
  HARASSMENT = 'harassment',
  HATE_SPEECH = 'hate_speech',
  VIOLENCE = 'violence',
  ADULT_CONTENT = 'adult_content',
  SCAM = 'scam',
  MISINFORMATION = 'misinformation',
  OTHER = 'other',
}

// Type definitions
interface ContentItem {
  id: string;
  userId: string;
  userName: string;
  userReputation: number;
  type: ContentType;
  content: string;
  createdAt: Date;
  priority: PriorityLevel;
  status: ModerationStatus;
  flaggedReasons: ModerationReason[];
  aiConfidence: number;
  aiSuggestion?: string;
}

interface ContentModerationQueueProps {
  className?: string;
}

export function ContentModerationQueue({ className }: ContentModerationQueueProps) {
  const [activeTab, setActiveTab] = useState<string>('pending');
  const [contentItems, setContentItems] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [contentTypeFilter, setContentTypeFilter] = useState<string>('all');
  const [selectedItem, setSelectedItem] = useState<ContentItem | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalItems, setTotalItems] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [itemsPerPage, setItemsPerPage] = useState<number>(10);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState<boolean>(false);
  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState<boolean>(false);
  const [selectedReason, setSelectedReason] = useState<ModerationReason | null>(null);
  const [actionLoading, setActionLoading] = useState<boolean>(false);

  const { toast } = useToast();

  // Fetch content items from the API
  useEffect(() => {
    fetchContentItems();
  }, [activeTab, searchQuery, priorityFilter, contentTypeFilter, currentPage, itemsPerPage]);

  const fetchContentItems = async () => {
    setLoading(true);
    try {
      // Build query params
      const params = new URLSearchParams();
      if (searchQuery) params.append('search', searchQuery);
      
      // Map the activeTab to status filter
      if (activeTab !== 'all') {
        params.append('status', activeTab);
      }
      
      if (priorityFilter !== 'all') params.append('priority', priorityFilter);
      if (contentTypeFilter !== 'all') params.append('type', contentTypeFilter);
      params.append('page', currentPage.toString());
      params.append('per', itemsPerPage.toString());
      
      const response = await fetch(`/api/admin/moderation?${params.toString()}`);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch moderation items: ${response.status}`);
      }
      
      const data = await response.json();
      
      // Convert string dates to Date objects
      const formattedItems = data.items.map((item: any) => ({
        ...item,
        createdAt: new Date(item.createdAt)
      }));
      
      setContentItems(formattedItems || []);
      setTotalItems(data.total || 0);
      setTotalPages(data.totalPages || 0);
    } catch (error) {
      console.error('Error fetching content items:', error);
      toast({
        title: "Error",
        description: "Failed to load moderation data. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleContentAction = async (itemId: string, action: 'approve' | 'reject' | 'flag', reason?: ModerationReason) => {
    try {
      setActionLoading(true);
      
      const payload: any = {
        itemId,
        action
      };
      
      if (action === 'reject' && reason) {
        payload.reason = reason;
      }
      
      const response = await fetch('/api/admin/moderation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      
      if (!response.ok) {
        throw new Error(`Failed to ${action} content: ${response.status}`);
      }
      
      const result = await response.json();
      
      // Update local state based on action
      let newStatus: ModerationStatus;
      switch(action) {
        case 'approve':
          newStatus = ModerationStatus.APPROVED;
          break;
        case 'reject':
          newStatus = ModerationStatus.REJECTED;
          break;
        case 'flag':
          newStatus = ModerationStatus.UNDER_REVIEW;
          break;
        default:
          newStatus = ModerationStatus.PENDING;
      }
      
      // Update the item in the list
      setContentItems(prevItems => 
        prevItems.map(item => 
          item.id === itemId 
            ? { ...item, status: newStatus } 
            : item
        )
      );
      
      // Update the selected item if in detail view
      if (selectedItem && selectedItem.id === itemId) {
        setSelectedItem({ ...selectedItem, status: newStatus });
      }
      
      // Show success toast
      toast({
        title: `Content ${action.charAt(0).toUpperCase() + action.slice(1)}ed`,
        description: result.message || `Content has been ${action}ed successfully.`
      });
      
      // Close any open dialogs
      setIsRejectDialogOpen(false);
      
      // Refresh data
      fetchContentItems();
      
    } catch (error) {
      console.error(`Error ${action}ing content:`, error);
      toast({
        title: "Error",
        description: `Failed to ${action} content. Please try again.`,
        variant: "destructive",
      });
    } finally {
      setActionLoading(false);
    }
  };

  const resetFilters = () => {
    setSearchQuery('');
    setPriorityFilter('all');
    setContentTypeFilter('all');
    setCurrentPage(1);
  };

  const viewItemDetails = (item: ContentItem) => {
    setSelectedItem(item);
    setIsDetailModalOpen(true);
  };

  const openRejectDialog = (item: ContentItem) => {
    setSelectedItem(item);
    setIsRejectDialogOpen(true);
  };

  const getPriorityBadgeVariant = (priority: string) => {
    switch (priority) {
      case PriorityLevel.CRITICAL:
        return "destructive";
      case PriorityLevel.HIGH:
        return "destructive";
      case PriorityLevel.MEDIUM:
        return "warning";
      case PriorityLevel.LOW:
        return "outline";
      default:
        return "secondary";
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case ModerationStatus.APPROVED:
        return "success";
      case ModerationStatus.REJECTED:
        return "destructive";
      case ModerationStatus.FLAGGED:
        return "warning";
      case ModerationStatus.UNDER_REVIEW:
        return "warning";
      case ModerationStatus.PENDING:
        return "secondary";
      default:
        return "outline";
    }
  };

  const getContentTypeIcon = (contentType: string) => {
    switch (contentType) {
      case ContentType.COMMENT:
        return <MessageSquare className="h-4 w-4" />;
      case ContentType.POST:
        return <FileText className="h-4 w-4" />;
      case ContentType.PROFILE:
        return <User className="h-4 w-4" />;
      case ContentType.MESSAGE:
        return <Mail className="h-4 w-4" />;
      case ContentType.REVIEW:
        return <Star className="h-4 w-4" />;
      default:
        return <File className="h-4 w-4" />;
    }
  };

  // Format date relative to now (e.g., "2 hours ago")
  const formatDate = (date: Date) => {
    try {
      return formatDistanceToNow(date, { addSuffix: true });
    } catch (error) {
      return 'Invalid date';
    }
  };

  return (
    <div className={className}>
      <Card>
        <CardHeader>
          <CardTitle className="text-xl font-bold flex items-center">
            <Shield className="mr-2 h-5 w-5" />
            Content Moderation Queue
          </CardTitle>
          <CardDescription>
            Review and take action on content that requires moderation
          </CardDescription>
        </CardHeader>
        
        <CardContent className="p-6">
          <Tabs defaultValue="pending" value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid grid-cols-5 mb-6">
              <TabsTrigger value="pending" className="flex items-center">
                <Clock className="mr-2 h-4 w-4" />
                Pending
              </TabsTrigger>
              <TabsTrigger value="flagged" className="flex items-center">
                <Flag className="mr-2 h-4 w-4" />
                Flagged
              </TabsTrigger>
              <TabsTrigger value="under_review" className="flex items-center">
                <Eye className="mr-2 h-4 w-4" />
                Under Review
              </TabsTrigger>
              <TabsTrigger value="approved" className="flex items-center">
                <CheckCircle className="mr-2 h-4 w-4" />
                Approved
              </TabsTrigger>
              <TabsTrigger value="rejected" className="flex items-center">
                <XCircle className="mr-2 h-4 w-4" />
                Rejected
              </TabsTrigger>
            </TabsList>
            
            <div className="flex flex-col gap-4 mb-6">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="search"
                    placeholder="Search content, users, or IDs..."
                    className="pl-8"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                
                <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                  <SelectTrigger className="w-full md:w-[180px]">
                    <span className="flex items-center">
                      <Filter className="mr-2 h-4 w-4" />
                      <SelectValue placeholder="Priority" />
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Priorities</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>
                
                <Select value={contentTypeFilter} onValueChange={setContentTypeFilter}>
                  <SelectTrigger className="w-full md:w-[180px]">
                    <span className="flex items-center">
                      <Filter className="mr-2 h-4 w-4" />
                      <SelectValue placeholder="Content Type" />
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="comment">Comments</SelectItem>
                    <SelectItem value="post">Posts</SelectItem>
                    <SelectItem value="profile">Profiles</SelectItem>
                    <SelectItem value="message">Messages</SelectItem>
                    <SelectItem value="review">Reviews</SelectItem>
                  </SelectContent>
                </Select>
                
                <Button 
                  variant="outline" 
                  className="w-full md:w-auto"
                  onClick={resetFilters}
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Reset Filters
                </Button>
              </div>
            </div>
            
            {loading ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
                <p className="text-muted-foreground">Loading moderation queue...</p>
              </div>
            ) : contentItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <AlertCircle className="h-8 w-8 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium">No content found</h3>
                <p className="text-muted-foreground max-w-md mt-2">
                  There are no content items matching your current filters. Try adjusting your search criteria or check back later.
                </p>
                <Button 
                  variant="outline" 
                  className="mt-4"
                  onClick={resetFilters}
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Reset Filters
                </Button>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Content</TableHead>
                        <TableHead>User</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Submitted</TableHead>
                        <TableHead>Priority</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {contentItems.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium">
                            <div className="max-w-xs">
                              <div className="truncate">
                                {item.content.substring(0, 60)}
                                {item.content.length > 60 ? '...' : ''}
                              </div>
                              <div className="text-xs text-muted-foreground mt-1">
                                ID: {item.id}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col">
                              <span>{item.userName}</span>
                              <span className="text-xs text-muted-foreground">
                                Rep: {item.userReputation}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center">
                              {getContentTypeIcon(item.type)}
                              <span className="ml-2 capitalize">
                                {item.type.toLowerCase()}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            {formatDate(item.createdAt)}
                          </TableCell>
                          <TableCell>
                            <Badge variant={getPriorityBadgeVariant(item.priority)} className="capitalize">
                              {item.priority}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={getStatusBadgeVariant(item.status)} className="capitalize">
                              {item.status.replace(/_/g, ' ')}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                onClick={() => viewItemDetails(item)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              
                              {item.status === ModerationStatus.PENDING && (
                                <>
                                  <Button 
                                    variant="ghost" 
                                    size="icon"
                                    className="text-green-600 hover:text-green-700 hover:bg-green-50"
                                    onClick={() => handleContentAction(item.id, 'approve')}
                                    disabled={actionLoading}
                                  >
                                    <CheckCircle className="h-4 w-4" />
                                  </Button>
                                  <Button 
                                    variant="ghost" 
                                    size="icon"
                                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                    onClick={() => openRejectDialog(item)}
                                    disabled={actionLoading}
                                  >
                                    <XCircle className="h-4 w-4" />
                                  </Button>
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                
                {totalPages > 1 && (
                  <div className="flex justify-center mt-6">
                    <Pagination>
                      <PaginationContent>
                        <PaginationItem>
                          <PaginationPrevious 
                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                            disabled={currentPage <= 1}
                          />
                        </PaginationItem>
                        
                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                          // Calculate page numbers to show (center around current page)
                          let pageNum;
                          if (totalPages <= 5) {
                            pageNum = i + 1;
                          } else if (currentPage <= 3) {
                            pageNum = i + 1;
                          } else if (currentPage >= totalPages - 2) {
                            pageNum = totalPages - 4 + i;
                          } else {
                            pageNum = currentPage - 2 + i;
                          }
                          
                          return (
                            <PaginationItem key={i}>
                              <PaginationLink
                                onClick={() => setCurrentPage(pageNum)}
                                isActive={currentPage === pageNum}
                              >
                                {pageNum}
                              </PaginationLink>
                            </PaginationItem>
                          );
                        })}
                        
                        {totalPages > 5 && currentPage < totalPages - 2 && (
                          <PaginationItem>
                            <PaginationEllipsis />
                          </PaginationItem>
                        )}
                        
                        <PaginationItem>
                          <PaginationNext 
                            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                            disabled={currentPage >= totalPages}
                          />
                        </PaginationItem>
                      </PaginationContent>
                    </Pagination>
                  </div>
                )}
              </>
            )}
          </Tabs>
        </CardContent>
      </Card>
      
      {/* Content Detail Modal */}
      {selectedItem && (
        <Dialog open={isDetailModalOpen} onOpenChange={setIsDetailModalOpen}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>Content Details</DialogTitle>
              <DialogDescription>
                ID: {selectedItem.id}
              </DialogDescription>
            </DialogHeader>
            
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 gap-4">
                <div className="space-y-1 col-span-1">
                  <p className="text-sm font-medium">Type</p>
                  <div className="flex items-center">
                    {getContentTypeIcon(selectedItem.type)}
                    <span className="ml-2 capitalize">{selectedItem.type.toLowerCase()}</span>
                  </div>
                </div>
                
                <div className="space-y-1 col-span-1">
                  <p className="text-sm font-medium">Status</p>
                  <Badge variant={getStatusBadgeVariant(selectedItem.status)} className="capitalize">
                    {selectedItem.status.replace(/_/g, ' ')}
                  </Badge>
                </div>
                
                <div className="space-y-1 col-span-1">
                  <p className="text-sm font-medium">Priority</p>
                  <Badge variant={getPriorityBadgeVariant(selectedItem.priority)} className="capitalize">
                    {selectedItem.priority}
                  </Badge>
                </div>
                
                <div className="space-y-1 col-span-1">
                  <p className="text-sm font-medium">Created At</p>
                  <p className="text-sm">{formatDate(selectedItem.createdAt)}</p>
                </div>
              </div>
              
              <div className="space-y-1">
                <p className="text-sm font-medium">User</p>
                <p className="text-sm">{selectedItem.userName} (ID: {selectedItem.userId})</p>
                <p className="text-xs text-muted-foreground">Reputation Score: {selectedItem.userReputation}/100</p>
              </div>
              
              <div className="space-y-1">
                <p className="text-sm font-medium">Content</p>
                <div className="bg-secondary/20 p-4 rounded-md whitespace-pre-wrap text-sm">
                  {selectedItem.content}
                </div>
              </div>
              
              {selectedItem.flaggedReasons && selectedItem.flaggedReasons.length > 0 && (
                <div className="space-y-1">
                  <p className="text-sm font-medium">Flagged Reasons</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedItem.flaggedReasons.map((reason, i) => (
                      <Badge key={i} variant="outline" className="capitalize">
                        {reason.replace(/_/g, ' ')}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              
              {selectedItem.aiConfidence > 0 && (
                <div className="space-y-1">
                  <p className="text-sm font-medium">AI Confidence Score: {Math.round(selectedItem.aiConfidence)}%</p>
                  {selectedItem.aiSuggestion && (
                    <p className="text-sm">
                      AI Suggestion: <span className="capitalize">{selectedItem.aiSuggestion}</span>
                    </p>
                  )}
                </div>
              )}
            </div>
            
            <DialogFooter className="flex justify-between">
              <div>
                <Button 
                  variant="outline" 
                  onClick={() => setIsDetailModalOpen(false)}
                >
                  Close
                </Button>
              </div>
              
              {selectedItem.status === ModerationStatus.PENDING && (
                <div className="flex gap-2">
                  <Button 
                    variant="outline"
                    className="border-amber-500 bg-amber-50 hover:bg-amber-100 text-amber-700"
                    onClick={() => handleContentAction(selectedItem.id, 'flag')}
                    disabled={actionLoading}
                  >
                    <Flag className="mr-2 h-4 w-4" />
                    Flag for Review
                  </Button>
                  
                  <Button 
                    variant="destructive"
                    onClick={() => openRejectDialog(selectedItem)}
                    disabled={actionLoading}
                  >
                    <XCircle className="mr-2 h-4 w-4" />
                    Reject
                  </Button>
                  
                  <Button 
                    variant="default"
                    className="bg-green-600 hover:bg-green-700"
                    onClick={() => handleContentAction(selectedItem.id, 'approve')}
                    disabled={actionLoading}
                  >
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Approve
                  </Button>
                </div>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
      
      {/* Reject Reason Dialog */}
      {selectedItem && (
        <Dialog open={isRejectDialogOpen} onOpenChange={setIsRejectDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Reject Content</DialogTitle>
              <DialogDescription>
                Select a reason for rejecting this content
              </DialogDescription>
            </DialogHeader>
            
            <div className="grid gap-4 py-4">
              <Select value={selectedReason || ''} onValueChange={(value) => setSelectedReason(value as ModerationReason)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a reason for rejection" />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(ModerationReason).map((reason) => (
                    <SelectItem key={reason} value={reason} className="capitalize">
                      {reason.replace(/_/g, ' ')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setIsRejectDialogOpen(false)}
                disabled={actionLoading}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => handleContentAction(selectedItem.id, 'reject', selectedReason || ModerationReason.OTHER)}
                disabled={actionLoading || !selectedReason}
              >
                {actionLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Reject Content
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
} 