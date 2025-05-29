import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toast } from "@/components/ui/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { PlusCircle, Filter, Search, AlertTriangle, CheckCircle, XCircle, Clock, Eye, MessageSquare, AlertCircle, BarChart, ShieldAlert, Zap } from "lucide-react";

// Enums for moderation
export enum ContentType {
  COMMENT = 'comment',
  POST = 'post',
  PROFILE = 'profile',
  MESSAGE = 'message',
  REVIEW = 'review',
}

export enum PriorityLevel {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

export enum ModerationStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  FLAGGED = 'flagged',
  UNDER_REVIEW = 'under_review',
}

export enum ModerationReason {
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

interface ModerationAction {
  id: string;
  name: string;
  description: string;
  consequenceDescription: string;
  template: string;
}

interface ModerationRule {
  id: string;
  name: string;
  description: string;
  keywords: string[];
  patterns: string[];
  contentTypes: ContentType[];
  priority: PriorityLevel;
  action: string;
  isActive: boolean;
}

interface ModeratorPerformance {
  moderatorId: string;
  moderatorName: string;
  itemsModerated: number;
  averageTimePerItem: number; // in seconds
  approvalRate: number;
  rejectionRate: number;
  accuracyScore: number;
}

// Main component
const ContentModerationDashboard: React.FC = () => {
  // State management
  const [activeTab, setActiveTab] = useState<string>("queue");
  const [contentItems, setContentItems] = useState<ContentItem[]>([]);
  const [rules, setRules] = useState<ModerationRule[]>([]);
  const [actionTemplates, setActionTemplates] = useState<ModerationAction[]>([]);
  const [moderatorPerformance, setModeratorPerformance] = useState<ModeratorPerformance[]>([]);
  const [selectedItem, setSelectedItem] = useState<ContentItem | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalItems, setTotalItems] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [itemsPerPage, setItemsPerPage] = useState<number>(10);
  
  const router = useRouter();

  // Fetch data from API
  const fetchModerationItems = async () => {
    setIsLoading(true);
    try {
      // Build query params
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (priorityFilter !== 'all') params.append('priority', priorityFilter);
      if (typeFilter !== 'all') params.append('type', typeFilter);
      params.append('page', currentPage.toString());
      params.append('per', itemsPerPage.toString());
      
      const response = await fetch(`/api/admin/moderation?${params.toString()}`);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch moderation items: ${response.status}`);
      }
      
      const data = await response.json();
      setContentItems(data.items || []);
      setTotalItems(data.total || 0);
      setTotalPages(data.totalPages || 0);
    } catch (error) {
      console.error("Error fetching moderation data:", error);
      toast({
        title: "Error",
        description: "Failed to load moderation data. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch rules, templates, and performance data
  const fetchAdditionalData = async () => {
    // These would be API calls in a real implementation
    // For now, we'll keep using the mock data functions
    setRules(generateMockRules());
    setActionTemplates(generateMockActionTemplates());
    setModeratorPerformance(generateMockModeratorPerformance());
  };

  // Initial data fetch
  useEffect(() => {
    fetchModerationItems();
    fetchAdditionalData();
  }, []);

  // Fetch data when filters or pagination changes
  useEffect(() => {
    fetchModerationItems();
  }, [searchTerm, priorityFilter, statusFilter, typeFilter, currentPage, itemsPerPage]);

  // Filter content items based on search and filters
  const filteredContentItems = useMemo(() => {
    return contentItems.filter((item) => {
      // Search term filter
      const matchesSearch = 
        searchTerm === "" || 
        item.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.id.toLowerCase().includes(searchTerm.toLowerCase());
      
      // Priority filter
      const matchesPriority = 
        priorityFilter === "all" || 
        item.priority === priorityFilter;
      
      // Status filter
      const matchesStatus = 
        statusFilter === "all" || 
        item.status === statusFilter;
      
      // Type filter
      const matchesType = 
        typeFilter === "all" || 
        item.type === typeFilter;
      
      return matchesSearch && matchesPriority && matchesStatus && matchesType;
    });
  }, [contentItems, searchTerm, priorityFilter, statusFilter, typeFilter]);

  // Functions for handling moderation actions
  const handleApproveContent = async (itemId: string) => {
    try {
      const response = await fetch('/api/admin/moderation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          itemId,
          action: 'approve',
        }),
      });
      
      if (!response.ok) {
        throw new Error(`Failed to approve content: ${response.status}`);
      }
      
      const result = await response.json();
      
      // Update local state
      setContentItems(prevItems => 
        prevItems.map(item => 
          item.id === itemId 
            ? { ...item, status: ModerationStatus.APPROVED } 
            : item
        )
      );
      
      toast({
        title: "Content Approved",
        description: "The content has been approved and is now visible to users.",
      });
    } catch (error) {
      console.error("Error approving content:", error);
      toast({
        title: "Error",
        description: "Failed to approve content. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleRejectContent = async (itemId: string, reason: ModerationReason) => {
    try {
      const response = await fetch('/api/admin/moderation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          itemId,
          action: 'reject',
          reason: reason,
        }),
      });
      
      if (!response.ok) {
        throw new Error(`Failed to reject content: ${response.status}`);
      }
      
      const result = await response.json();
      
      // Update local state
      setContentItems(prevItems => 
        prevItems.map(item => 
          item.id === itemId 
            ? { ...item, status: ModerationStatus.REJECTED } 
            : item
        )
      );
      
      toast({
        title: "Content Rejected",
        description: `The content has been rejected for reason: ${reason}.`,
      });
    } catch (error) {
      console.error("Error rejecting content:", error);
      toast({
        title: "Error",
        description: "Failed to reject content. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleFlagForReview = async (itemId: string) => {
    try {
      const response = await fetch('/api/admin/moderation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          itemId,
          action: 'flag',
        }),
      });
      
      if (!response.ok) {
        throw new Error(`Failed to flag content: ${response.status}`);
      }
      
      const result = await response.json();
      
      // Update local state
      setContentItems(prevItems => 
        prevItems.map(item => 
          item.id === itemId 
            ? { ...item, status: ModerationStatus.UNDER_REVIEW } 
            : item
        )
      );
      
      toast({
        title: "Content Flagged",
        description: "The content has been flagged for additional review.",
      });
    } catch (error) {
      console.error("Error flagging content:", error);
      toast({
        title: "Error",
        description: "Failed to flag content. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Mock data generation functions
  const generateMockContentItems = (): ContentItem[] => {
    // Mock data would be replaced with actual API data
    const items: ContentItem[] = [];
    const contentTypes = Object.values(ContentType);
    const priorityLevels = Object.values(PriorityLevel);
    const statuses = Object.values(ModerationStatus);
    const reasons = Object.values(ModerationReason);
    
    for (let i = 1; i <= 50; i++) {
      const randomType = contentTypes[Math.floor(Math.random() * contentTypes.length)];
      const randomPriority = priorityLevels[Math.floor(Math.random() * priorityLevels.length)];
      const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
      const randomReasons = [
        reasons[Math.floor(Math.random() * reasons.length)],
        reasons[Math.floor(Math.random() * reasons.length)]
      ];
      
      items.push({
        id: `content-${i}`,
        userId: `user-${Math.floor(Math.random() * 1000)}`,
        userName: `User ${Math.floor(Math.random() * 1000)}`,
        userReputation: Math.floor(Math.random() * 100),
        type: randomType,
        content: `This is a sample ${randomType} content that needs moderation. ${i % 5 === 0 ? 'It might contain suspicious language or topics.' : ''}`,
        createdAt: new Date(Date.now() - Math.random() * 86400000 * 30),
        priority: randomPriority,
        status: randomStatus,
        flaggedReasons: [...new Set(randomReasons)],
        aiConfidence: Math.random() * 100,
        aiSuggestion: i % 3 === 0 ? 'This content contains language patterns typical of spam/scam attempts.' : undefined
      });
    }
    
    return items;
  };

  const generateMockRules = (): ModerationRule[] => {
    return [
      {
        id: "rule-1",
        name: "Spam Detection",
        description: "Detects common spam patterns and keywords",
        keywords: ["buy now", "click here", "free money", "limited time offer"],
        patterns: ["\\b\\d{3}-\\d{3}-\\d{4}\\b", "\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Z|a-z]{2,}\\b"],
        contentTypes: [ContentType.COMMENT, ContentType.POST, ContentType.MESSAGE],
        priority: PriorityLevel.MEDIUM,
        action: "Flag for review",
        isActive: true
      },
      {
        id: "rule-2",
        name: "Harassment Detection",
        description: "Identifies potential harassment or bullying content",
        keywords: ["stupid", "idiot", "hate you", "kill yourself"],
        patterns: [],
        contentTypes: [ContentType.COMMENT, ContentType.MESSAGE],
        priority: PriorityLevel.HIGH,
        action: "Auto-reject",
        isActive: true
      },
      {
        id: "rule-3",
        name: "Adult Content Filter",
        description: "Filters explicit adult content",
        keywords: ["18+", "adult content", "explicit"],
        patterns: [],
        contentTypes: [ContentType.POST, ContentType.PROFILE],
        priority: PriorityLevel.HIGH,
        action: "Flag for review",
        isActive: true
      }
    ];
  };

  const generateMockActionTemplates = (): ModerationAction[] => {
    return [
      {
        id: "action-1",
        name: "First Warning",
        description: "Send a first warning to the user",
        consequenceDescription: "No immediate action taken besides notification",
        template: "Dear {{userName}},\n\nWe've noticed that your recent {{contentType}} violated our community guidelines regarding {{violationType}}. This is a friendly reminder to review our guidelines.\n\nRegards,\nThe Moderation Team"
      },
      {
        id: "action-2",
        name: "Content Removal",
        description: "Remove the content and notify the user",
        consequenceDescription: "Content is permanently removed",
        template: "Dear {{userName}},\n\nYour recent {{contentType}} has been removed for violating our community guidelines regarding {{violationType}}. Repeated violations may result in account restrictions.\n\nRegards,\nThe Moderation Team"
      },
      {
        id: "action-3",
        name: "Temporary Suspension",
        description: "Suspend the user account for 3 days",
        consequenceDescription: "User cannot post for 3 days",
        template: "Dear {{userName}},\n\nDue to repeated violations of our community guidelines, your account has been temporarily suspended for 3 days. During this time, you will not be able to post new content.\n\nRegards,\nThe Moderation Team"
      }
    ];
  };

  const generateMockModeratorPerformance = (): ModeratorPerformance[] => {
    return [
      {
        moderatorId: "mod-1",
        moderatorName: "John Smith",
        itemsModerated: 245,
        averageTimePerItem: 45,
        approvalRate: 0.68,
        rejectionRate: 0.32,
        accuracyScore: 0.92
      },
      {
        moderatorId: "mod-2",
        moderatorName: "Emma Johnson",
        itemsModerated: 312,
        averageTimePerItem: 38,
        approvalRate: 0.72,
        rejectionRate: 0.28,
        accuracyScore: 0.94
      },
      {
        moderatorId: "mod-3",
        moderatorName: "Michael Brown",
        itemsModerated: 189,
        averageTimePerItem: 52,
        approvalRate: 0.65,
        rejectionRate: 0.35,
        accuracyScore: 0.89
      }
    ];
  };

  // Helper functions for UI
  const getPriorityBadge = (priority: PriorityLevel) => {
    switch (priority) {
      case PriorityLevel.LOW:
        return <Badge variant="outline" className="bg-gray-100">Low</Badge>;
      case PriorityLevel.MEDIUM:
        return <Badge variant="outline" className="bg-blue-100">Medium</Badge>;
      case PriorityLevel.HIGH:
        return <Badge variant="outline" className="bg-orange-100">High</Badge>;
      case PriorityLevel.CRITICAL:
        return <Badge variant="outline" className="bg-red-100">Critical</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  const getStatusBadge = (status: ModerationStatus) => {
    switch (status) {
      case ModerationStatus.PENDING:
        return <Badge variant="outline" className="bg-yellow-100 text-yellow-800">Pending</Badge>;
      case ModerationStatus.APPROVED:
        return <Badge variant="outline" className="bg-green-100 text-green-800">Approved</Badge>;
      case ModerationStatus.REJECTED:
        return <Badge variant="outline" className="bg-red-100 text-red-800">Rejected</Badge>;
      case ModerationStatus.FLAGGED:
        return <Badge variant="outline" className="bg-purple-100 text-purple-800">Flagged</Badge>;
      case ModerationStatus.UNDER_REVIEW:
        return <Badge variant="outline" className="bg-blue-100 text-blue-800">Under Review</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  return (
    <div className="container mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Content Moderation Dashboard</h1>
        <Button onClick={() => router.push('/admin/settings/moderation')}>
          Settings
        </Button>
      </div>

      {/* Main tabs for different sections */}
      <Tabs defaultValue={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid grid-cols-5 mb-6">
          <TabsTrigger value="queue">
            <Clock className="mr-2 h-4 w-4" />
            Moderation Queue
          </TabsTrigger>
          <TabsTrigger value="rules">
            <ShieldAlert className="mr-2 h-4 w-4" />
            Rules Engine
          </TabsTrigger>
          <TabsTrigger value="scanning">
            <Zap className="mr-2 h-4 w-4" />
            Automated Scanning
          </TabsTrigger>
          <TabsTrigger value="templates">
            <MessageSquare className="mr-2 h-4 w-4" />
            Action Templates
          </TabsTrigger>
          <TabsTrigger value="metrics">
            <BarChart className="mr-2 h-4 w-4" />
            Performance Metrics
          </TabsTrigger>
        </TabsList>

        {/* Moderation Queue Tab */}
        <TabsContent value="queue" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Moderation Queue</CardTitle>
              <CardDescription>
                Review and take action on content flagged for moderation
              </CardDescription>
              
              <div className="flex flex-wrap gap-2 mt-4">
                <div className="flex-1 min-w-[200px]">
                  <Input
                    placeholder="Search content, username, or ID..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full"
                    icon={<Search className="h-4 w-4" />}
                  />
                </div>
                
                <div className="flex-1 min-w-[150px]">
                  <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="Priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Priorities</SelectItem>
                      <SelectItem value={PriorityLevel.LOW}>Low</SelectItem>
                      <SelectItem value={PriorityLevel.MEDIUM}>Medium</SelectItem>
                      <SelectItem value={PriorityLevel.HIGH}>High</SelectItem>
                      <SelectItem value={PriorityLevel.CRITICAL}>Critical</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="flex-1 min-w-[150px]">
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value={ModerationStatus.PENDING}>Pending</SelectItem>
                      <SelectItem value={ModerationStatus.APPROVED}>Approved</SelectItem>
                      <SelectItem value={ModerationStatus.REJECTED}>Rejected</SelectItem>
                      <SelectItem value={ModerationStatus.FLAGGED}>Flagged</SelectItem>
                      <SelectItem value={ModerationStatus.UNDER_REVIEW}>Under Review</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="flex-1 min-w-[150px]">
                  <Select value={typeFilter} onValueChange={setTypeFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="Content Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value={ContentType.COMMENT}>Comments</SelectItem>
                      <SelectItem value={ContentType.POST}>Posts</SelectItem>
                      <SelectItem value={ContentType.PROFILE}>Profiles</SelectItem>
                      <SelectItem value={ContentType.MESSAGE}>Messages</SelectItem>
                      <SelectItem value={ContentType.REVIEW}>Reviews</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            
            <CardContent>
              {isLoading ? (
                // Loading state
                <div className="space-y-4">
                  {Array(5).fill(0).map((_, i) => (
                    <div key={i} className="flex items-center space-x-4">
                      <Skeleton className="h-12 w-12 rounded-full" />
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-[250px]" />
                        <Skeleton className="h-4 w-[200px]" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                // Content items table
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[100px]">Priority</TableHead>
                      <TableHead>Content</TableHead>
                      <TableHead className="w-[150px]">User</TableHead>
                      <TableHead className="w-[120px]">Type</TableHead>
                      <TableHead className="w-[120px]">Status</TableHead>
                      <TableHead className="w-[150px]">Created</TableHead>
                      <TableHead className="w-[100px]">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredContentItems.length > 0 ? (
                      filteredContentItems.map((item) => (
                        <TableRow key={item.id} className="cursor-pointer hover:bg-gray-50">
                          <TableCell>{getPriorityBadge(item.priority)}</TableCell>
                          <TableCell>
                            <div className="max-w-md truncate">
                              {item.content}
                              {item.aiSuggestion && (
                                <div className="mt-1 text-xs text-amber-600 flex items-center gap-1">
                                  <AlertTriangle className="h-3 w-3" />
                                  <span>AI: {item.aiSuggestion}</span>
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col">
                              <span>{item.userName}</span>
                              <span className="text-xs text-gray-500">Rep: {item.userReputation}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">
                              {item.type.charAt(0).toUpperCase() + item.type.slice(1)}
                            </Badge>
                          </TableCell>
                          <TableCell>{getStatusBadge(item.status)}</TableCell>
                          <TableCell>{formatDate(item.createdAt)}</TableCell>
                          <TableCell>
                            <div className="flex space-x-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setSelectedItem(item)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleApproveContent(item.id)}
                                disabled={item.status === ModerationStatus.APPROVED}
                              >
                                <CheckCircle className="h-4 w-4 text-green-500" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleRejectContent(item.id, ModerationReason.OTHER)}
                                disabled={item.status === ModerationStatus.REJECTED}
                              >
                                <XCircle className="h-4 w-4 text-red-500" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-4">
                          No content items found matching the current filters.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
            
            <CardFooter className="justify-between">
              <div className="text-sm text-gray-500">
                Showing {filteredContentItems.length} of {contentItems.length} items
              </div>
              {/* Pagination */}
              {!isLoading && contentItems.length > 0 && (
                <div className="flex items-center justify-between mt-4">
                  <div className="text-sm text-muted-foreground">
                    Showing {contentItems.length} of {totalItems} items
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                    >
                      Previous
                    </Button>
                    <div className="flex items-center space-x-1">
                      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        // Show page numbers around current page
                        let pageNum = 1;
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
                          <Button
                            key={pageNum}
                            variant={currentPage === pageNum ? "default" : "outline"}
                            size="sm"
                            onClick={() => setCurrentPage(pageNum)}
                            className="w-8 h-8 p-0"
                          >
                            {pageNum}
                          </Button>
                        );
                      })}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                      disabled={currentPage === totalPages || totalPages === 0}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </CardFooter>
          </Card>
        </TabsContent>

        {/* Rules Engine Tab - Just a scaffold for now */}
        <TabsContent value="rules" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Content Filtering Rules</CardTitle>
                  <CardDescription>
                    Create and manage automated content filtering rules
                  </CardDescription>
                </div>
                <Button>
                  <PlusCircle className="mr-2 h-4 w-4" />
                  New Rule
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[200px]">Rule Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="w-[120px]">Priority</TableHead>
                    <TableHead className="w-[120px]">Action</TableHead>
                    <TableHead className="w-[100px]">Status</TableHead>
                    <TableHead className="w-[100px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rules.map((rule) => (
                    <TableRow key={rule.id}>
                      <TableCell className="font-medium">{rule.name}</TableCell>
                      <TableCell>{rule.description}</TableCell>
                      <TableCell>{getPriorityBadge(rule.priority)}</TableCell>
                      <TableCell>{rule.action}</TableCell>
                      <TableCell>
                        <Badge variant={rule.isActive ? "success" : "secondary"}>
                          {rule.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex space-x-1">
                          <Button variant="ghost" size="icon">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Automated Scanning Tab - Placeholder for now */}
        <TabsContent value="scanning" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Automated Content Scanning</CardTitle>
              <CardDescription>
                Configure AI-assisted content scanning and moderation
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">AI Moderation Settings</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="flex justify-between items-center">
                          <div>
                            <h4 className="font-medium">Auto-moderation Threshold</h4>
                            <p className="text-sm text-gray-500">Content with AI confidence above this threshold will be auto-moderated</p>
                          </div>
                          <Select defaultValue="80">
                            <SelectTrigger className="w-24">
                              <SelectValue placeholder="Threshold" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="70">70%</SelectItem>
                              <SelectItem value="80">80%</SelectItem>
                              <SelectItem value="90">90%</SelectItem>
                              <SelectItem value="95">95%</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        
                        <div className="flex justify-between items-center">
                          <div>
                            <h4 className="font-medium">Enable Auto-rejection</h4>
                            <p className="text-sm text-gray-500">Automatically reject content with high confidence of violation</p>
                          </div>
                          <Switch defaultChecked={true} />
                        </div>
                        
                        <div className="flex justify-between items-center">
                          <div>
                            <h4 className="font-medium">Content Types</h4>
                            <p className="text-sm text-gray-500">Select which content types to scan</p>
                          </div>
                          <div>
                            <Button variant="outline" size="sm">Configure</Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Scanning Performance</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div>
                          <div className="flex justify-between mb-1">
                            <span className="text-sm font-medium">Accuracy</span>
                            <span className="text-sm font-medium">92%</span>
                          </div>
                          <Progress value={92} className="h-2" />
                        </div>
                        
                        <div>
                          <div className="flex justify-between mb-1">
                            <span className="text-sm font-medium">False Positives</span>
                            <span className="text-sm font-medium">3.2%</span>
                          </div>
                          <Progress value={3.2} className="h-2" />
                        </div>
                        
                        <div>
                          <div className="flex justify-between mb-1">
                            <span className="text-sm font-medium">False Negatives</span>
                            <span className="text-sm font-medium">4.8%</span>
                          </div>
                          <Progress value={4.8} className="h-2" />
                        </div>
                        
                        <div className="pt-2">
                          <Button variant="outline" size="sm">View Detailed Analytics</Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
                
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Keyword and Pattern Alerting</CardTitle>
                    <CardDescription>
                      Configure keywords and patterns to flag content for review
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex flex-wrap gap-2">
                        <Badge className="px-3 py-1">
                          <span>prohibited_term_1</span>
                          <Button variant="ghost" size="icon" className="h-4 w-4 ml-1">
                            <XCircle className="h-3 w-3" />
                          </Button>
                        </Badge>
                        <Badge className="px-3 py-1">
                          <span>prohibited_term_2</span>
                          <Button variant="ghost" size="icon" className="h-4 w-4 ml-1">
                            <XCircle className="h-3 w-3" />
                          </Button>
                        </Badge>
                      </div>
                      
                      <div className="flex gap-2">
                        <Input placeholder="Add new keyword or pattern..." className="flex-1" />
                        <Button>Add</Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Action Templates Tab - Placeholder for now */}
        <TabsContent value="templates" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Moderation Action Templates</CardTitle>
                  <CardDescription>
                    Manage templates for common moderation actions
                  </CardDescription>
                </div>
                <Button>
                  <PlusCircle className="mr-2 h-4 w-4" />
                  New Template
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[200px]">Template Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="w-[200px]">Consequence</TableHead>
                    <TableHead className="w-[100px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {actionTemplates.map((template) => (
                    <TableRow key={template.id}>
                      <TableCell className="font-medium">{template.name}</TableCell>
                      <TableCell>{template.description}</TableCell>
                      <TableCell>{template.consequenceDescription}</TableCell>
                      <TableCell>
                        <div className="flex space-x-1">
                          <Button variant="ghost" size="icon">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Metrics Tab - Placeholder for now */}
        <TabsContent value="metrics" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Moderation Team Performance</CardTitle>
              <CardDescription>
                Track and analyze moderation team performance metrics
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Moderator</TableHead>
                    <TableHead className="text-right">Items Moderated</TableHead>
                    <TableHead className="text-right">Avg. Time (sec)</TableHead>
                    <TableHead className="text-right">Approval Rate</TableHead>
                    <TableHead className="text-right">Rejection Rate</TableHead>
                    <TableHead className="text-right">Accuracy Score</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {moderatorPerformance.map((moderator) => (
                    <TableRow key={moderator.moderatorId}>
                      <TableCell className="font-medium">{moderator.moderatorName}</TableCell>
                      <TableCell className="text-right">{moderator.itemsModerated}</TableCell>
                      <TableCell className="text-right">{moderator.averageTimePerItem}</TableCell>
                      <TableCell className="text-right">{(moderator.approvalRate * 100).toFixed(1)}%</TableCell>
                      <TableCell className="text-right">{(moderator.rejectionRate * 100).toFixed(1)}%</TableCell>
                      <TableCell className="text-right">{(moderator.accuracyScore * 100).toFixed(1)}%</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Selected item detail modal could be added here */}
    </div>
  );
};

// This is a missing component that needs to be imported or created
const Switch = ({ defaultChecked }: { defaultChecked: boolean }) => {
  return (
    <div className="flex items-center">
      <div className={`w-10 h-5 rounded-full p-1 ${defaultChecked ? 'bg-green-500' : 'bg-gray-300'}`}>
        <div className={`w-3 h-3 bg-white rounded-full transform transition-transform ${defaultChecked ? 'translate-x-5' : ''}`}></div>
      </div>
    </div>
  );
};

export default ContentModerationDashboard; 