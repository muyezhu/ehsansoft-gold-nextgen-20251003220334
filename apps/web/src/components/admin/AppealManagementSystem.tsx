import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/use-toast";
import { 
  Search, Filter, Eye, CheckCircle, XCircle, MessageSquare, 
  Clock, AlertTriangle, Calendar, User, FileText, Archive
} from 'lucide-react';

// Types for appeals
enum AppealStatus {
  PENDING = 'pending',
  IN_REVIEW = 'in_review',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  ESCALATED = 'escalated',
  CLOSED = 'closed',
}

enum AppealType {
  CONTENT_REMOVAL = 'content_removal',
  ACCOUNT_SUSPENSION = 'account_suspension',
  ACCOUNT_TERMINATION = 'account_termination',
  WARNING = 'warning',
  OTHER = 'other',
}

interface Appeal {
  id: string;
  userId: string;
  userName: string;
  type: AppealType;
  status: AppealStatus;
  reason: string;
  description: string;
  originalActionDate: Date;
  originalActionId: string;
  originalActionType: string;
  appealDate: Date;
  reviewDate: Date | null;
  reviewerId: string | null;
  reviewerName: string | null;
  reviewNotes: string | null;
  decision: string | null;
  attachments: string[];
  priority: 'low' | 'medium' | 'high';
}

interface AppealManagementSystemProps {
  onAppealStatusUpdate?: (id: string, status: AppealStatus, notes: string) => void;
  onAppealAssign?: (id: string, moderatorId: string) => void;
}

const AppealManagementSystem: React.FC<AppealManagementSystemProps> = ({
  onAppealStatusUpdate,
  onAppealAssign,
}) => {
  const [appeals, setAppeals] = useState<Appeal[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [selectedAppeal, setSelectedAppeal] = useState<Appeal | null>(null);
  const [isAppealDetailOpen, setIsAppealDetailOpen] = useState<boolean>(false);
  const [responseNotes, setResponseNotes] = useState<string>("");
  const [assignedTo, setAssignedTo] = useState<string>("");

  // List of moderators for assignment
  const moderators = [
    { id: "mod-1", name: "John Smith" },
    { id: "mod-2", name: "Emma Johnson" },
    { id: "mod-3", name: "Michael Brown" },
    { id: "mod-4", name: "Sarah Davis" },
  ];

  // Load appeals (mock data for now)
  useEffect(() => {
    const fetchData = async () => {
      try {
        // This would be an API call in a real implementation
        setAppeals(generateMockAppeals());
        setIsLoading(false);
      } catch (error) {
        console.error("Error fetching appeals:", error);
        toast({
          title: "Error",
          description: "Failed to load appeal data. Please try again.",
          variant: "destructive",
        });
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  // Filter appeals based on search and filters
  const filteredAppeals = appeals.filter((appeal) => {
    const matchesSearch = 
      searchTerm === "" || 
      appeal.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      appeal.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      appeal.description.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = 
      statusFilter === "all" || 
      appeal.status === statusFilter;
    
    const matchesType = 
      typeFilter === "all" || 
      appeal.type === typeFilter;
    
    return matchesSearch && matchesStatus && matchesType;
  });

  // Open appeal detail dialog
  const openAppealDetail = (appeal: Appeal) => {
    setSelectedAppeal(appeal);
    setResponseNotes(appeal.reviewNotes || "");
    setAssignedTo(appeal.reviewerId || "");
    setIsAppealDetailOpen(true);
  };

  // Update appeal status
  const updateAppealStatus = (status: AppealStatus) => {
    if (!selectedAppeal) return;
    
    if (status === AppealStatus.APPROVED || status === AppealStatus.REJECTED) {
      if (!responseNotes.trim()) {
        toast({
          title: "Error",
          description: "Please provide response notes for the decision.",
          variant: "destructive",
        });
        return;
      }
    }
    
    const updatedAppeal: Appeal = {
      ...selectedAppeal,
      status,
      reviewDate: new Date(),
      reviewerId: "current-moderator-id", // In a real implementation, this would be the current user's ID
      reviewerName: "Current Moderator", // In a real implementation, this would be the current user's name
      reviewNotes: responseNotes,
      decision: status === AppealStatus.APPROVED ? "Appeal approved" : 
        status === AppealStatus.REJECTED ? "Appeal rejected" : null,
    };
    
    setAppeals(appeals.map(appeal => 
      appeal.id === selectedAppeal.id ? updatedAppeal : appeal
    ));
    
    setSelectedAppeal(updatedAppeal);
    
    if (onAppealStatusUpdate) {
      onAppealStatusUpdate(selectedAppeal.id, status, responseNotes);
    }
    
    toast({
      title: `Appeal ${status.charAt(0).toUpperCase() + status.slice(1)}`,
      description: `The appeal has been marked as ${status}.`,
      variant: "default",
    });
  };

  // Assign appeal to moderator
  const assignAppeal = () => {
    if (!selectedAppeal || !assignedTo) return;
    
    const moderator = moderators.find(m => m.id === assignedTo);
    if (!moderator) return;
    
    const updatedAppeal: Appeal = {
      ...selectedAppeal,
      status: AppealStatus.IN_REVIEW,
      reviewerId: moderator.id,
      reviewerName: moderator.name,
    };
    
    setAppeals(appeals.map(appeal => 
      appeal.id === selectedAppeal.id ? updatedAppeal : appeal
    ));
    
    setSelectedAppeal(updatedAppeal);
    
    if (onAppealAssign) {
      onAppealAssign(selectedAppeal.id, moderator.id);
    }
    
    toast({
      title: "Appeal Assigned",
      description: `The appeal has been assigned to ${moderator.name}.`,
      variant: "default",
    });
  };

  // Generate mock appeals
  const generateMockAppeals = (): Appeal[] => {
    const mockAppeals: Appeal[] = [];
    
    const statuses = Object.values(AppealStatus);
    const types = Object.values(AppealType);
    const priorities = ['low', 'medium', 'high'] as const;
    
    for (let i = 1; i <= 50; i++) {
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const type = types[Math.floor(Math.random() * types.length)];
      const priority = priorities[Math.floor(Math.random() * priorities.length)];
      
      // Generate dates
      const appealDate = new Date();
      appealDate.setDate(appealDate.getDate() - Math.floor(Math.random() * 30)); // Within last 30 days
      
      const originalActionDate = new Date(appealDate);
      originalActionDate.setDate(originalActionDate.getDate() - Math.floor(Math.random() * 14) - 1); // 1-14 days before appeal
      
      let reviewDate: Date | null = null;
      if (status !== AppealStatus.PENDING) {
        reviewDate = new Date(appealDate);
        reviewDate.setDate(reviewDate.getDate() + Math.floor(Math.random() * 5) + 1); // 1-5 days after appeal
      }
      
      // Generate reviewer info if applicable
      let reviewerId: string | null = null;
      let reviewerName: string | null = null;
      let reviewNotes: string | null = null;
      let decision: string | null = null;
      
      if (status !== AppealStatus.PENDING && status !== AppealStatus.IN_REVIEW) {
        const reviewer = moderators[Math.floor(Math.random() * moderators.length)];
        reviewerId = reviewer.id;
        reviewerName = reviewer.name;
        reviewNotes = `After reviewing the appeal and the original content, I've determined that ${
          status === AppealStatus.APPROVED ? 
          "the original moderation action was not appropriate. The content does not violate our community guidelines." : 
          "the original moderation action was appropriate. The content clearly violates our community guidelines regarding prohibited content."
        }`;
        
        decision = status === AppealStatus.APPROVED ? 
          "Appeal approved. Original action reversed." : 
          "Appeal rejected. Original moderation decision stands.";
      } else if (status === AppealStatus.IN_REVIEW) {
        const reviewer = moderators[Math.floor(Math.random() * moderators.length)];
        reviewerId = reviewer.id;
        reviewerName = reviewer.name;
      }
      
      mockAppeals.push({
        id: `appeal-${i}`,
        userId: `user-${i + 100}`,
        userName: `User${i + 100}`,
        type,
        status,
        reason: generateAppealReason(type),
        description: generateAppealDescription(type),
        originalActionDate,
        originalActionId: `action-${i + 200}`,
        originalActionType: type === AppealType.CONTENT_REMOVAL ? "Content Removal" : 
          type === AppealType.ACCOUNT_SUSPENSION ? "Account Suspension" :
          type === AppealType.ACCOUNT_TERMINATION ? "Account Termination" :
          type === AppealType.WARNING ? "Warning" : "Other Action",
        appealDate,
        reviewDate,
        reviewerId,
        reviewerName,
        reviewNotes,
        decision,
        attachments: i % 3 === 0 ? [`screenshot-${i}.png`, `evidence-${i}.pdf`] : [],
        priority,
      });
    }
    
    return mockAppeals;
  };

  // Generate appeal reason based on type
  const generateAppealReason = (type: AppealType): string => {
    switch (type) {
      case AppealType.CONTENT_REMOVAL:
        return "My content does not violate community guidelines";
      case AppealType.ACCOUNT_SUSPENSION:
        return "My account was suspended unfairly";
      case AppealType.ACCOUNT_TERMINATION:
        return "My account termination was a mistake";
      case AppealType.WARNING:
        return "The warning was issued in error";
      default:
        return "The moderation action was incorrect";
    }
  };

  // Generate detailed appeal description
  const generateAppealDescription = (type: AppealType): string => {
    switch (type) {
      case AppealType.CONTENT_REMOVAL:
        return "I believe my content was removed incorrectly. The post was about [topic] and did not contain any prohibited material. I've attached a screenshot of the original content for review.";
      case AppealType.ACCOUNT_SUSPENSION:
        return "My account was suspended for allegedly violating community guidelines, but I have not posted any content that violates the terms. I've been a member in good standing for over a year.";
      case AppealType.ACCOUNT_TERMINATION:
        return "My account was terminated without clear explanation. I've never knowingly violated any terms of service and request a review of this decision.";
      case AppealType.WARNING:
        return "I received a warning for a post that I believe complies with all guidelines. The warning cited prohibited content, but my post was about [topic] which is allowed.";
      default:
        return "I'd like to appeal this moderation decision because I believe it was made in error. Please review my case.";
    }
  };

  // Helper functions for UI
  const getStatusBadge = (status: AppealStatus) => {
    switch (status) {
      case AppealStatus.PENDING:
        return <Badge variant="outline" className="bg-yellow-100 text-yellow-800">Pending</Badge>;
      case AppealStatus.IN_REVIEW:
        return <Badge variant="outline" className="bg-blue-100 text-blue-800">In Review</Badge>;
      case AppealStatus.APPROVED:
        return <Badge variant="outline" className="bg-green-100 text-green-800">Approved</Badge>;
      case AppealStatus.REJECTED:
        return <Badge variant="outline" className="bg-red-100 text-red-800">Rejected</Badge>;
      case AppealStatus.ESCALATED:
        return <Badge variant="outline" className="bg-purple-100 text-purple-800">Escalated</Badge>;
      case AppealStatus.CLOSED:
        return <Badge variant="outline" className="bg-gray-100 text-gray-800">Closed</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  const getTypeBadge = (type: AppealType) => {
    switch (type) {
      case AppealType.CONTENT_REMOVAL:
        return <Badge variant="secondary">Content Removal</Badge>;
      case AppealType.ACCOUNT_SUSPENSION:
        return <Badge variant="secondary">Account Suspension</Badge>;
      case AppealType.ACCOUNT_TERMINATION:
        return <Badge variant="secondary">Account Termination</Badge>;
      case AppealType.WARNING:
        return <Badge variant="secondary">Warning</Badge>;
      case AppealType.OTHER:
        return <Badge variant="secondary">Other</Badge>;
      default:
        return <Badge variant="secondary">Unknown</Badge>;
    }
  };

  const getPriorityBadge = (priority: 'low' | 'medium' | 'high') => {
    switch (priority) {
      case 'low':
        return <Badge variant="outline" className="bg-blue-100 text-blue-800">Low</Badge>;
      case 'medium':
        return <Badge variant="outline" className="bg-yellow-100 text-yellow-800">Medium</Badge>;
      case 'high':
        return <Badge variant="outline" className="bg-red-100 text-red-800">High</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  const formatDate = (date: Date | null) => {
    if (!date) return "N/A";
    
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  // Format appeal type for display
  const formatAppealType = (type: AppealType) => {
    return type.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    ).join(' ');
  };

  // Format appeal status for display
  const formatAppealStatus = (status: AppealStatus) => {
    return status.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    ).join(' ');
  };

  // If loading, show loading state
  if (isLoading) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <FileText className="mr-2 h-5 w-5" />
            Appeal Management System
          </CardTitle>
          <CardDescription>
            Review and respond to user appeals for moderation actions
          </CardDescription>
          
          <div className="mt-4 flex flex-wrap gap-2 md:flex-nowrap">
            <div className="flex-1 min-w-[200px]">
              <Input
                placeholder="Search appeals..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full"
                icon={<Search className="h-4 w-4" />}
              />
            </div>
            
            <div className="min-w-[150px]">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  {Object.values(AppealStatus).map((status) => (
                    <SelectItem key={status} value={status}>
                      {formatAppealStatus(status)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="min-w-[150px]">
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  {Object.values(AppealType).map((type) => (
                    <SelectItem key={type} value={type}>
                      {formatAppealType(type)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Appeal Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAppeals.length > 0 ? (
                filteredAppeals.map((appeal) => (
                  <TableRow key={appeal.id}>
                    <TableCell className="font-mono text-xs">{appeal.id}</TableCell>
                    <TableCell>{appeal.userName}</TableCell>
                    <TableCell>{getTypeBadge(appeal.type)}</TableCell>
                    <TableCell>{formatDate(appeal.appealDate)}</TableCell>
                    <TableCell>{getStatusBadge(appeal.status)}</TableCell>
                    <TableCell>{getPriorityBadge(appeal.priority)}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => openAppealDetail(appeal)}>
                        <Eye className="mr-2 h-4 w-4" />
                        View Details
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-4">
                    No appeals found matching the current filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
        
        <CardFooter className="flex justify-between text-sm text-gray-500">
          <div>
            Showing {filteredAppeals.length} of {appeals.length} appeals
          </div>
          {/* Pagination could be added here */}
        </CardFooter>
      </Card>

      {/* Appeal Detail Dialog */}
      {selectedAppeal && (
        <Dialog open={isAppealDetailOpen} onOpenChange={setIsAppealDetailOpen}>
          <DialogContent className="sm:max-w-[700px]">
            <DialogHeader>
              <DialogTitle className="flex items-center">
                <FileText className="mr-2 h-5 w-5" />
                Appeal #{selectedAppeal.id}
              </DialogTitle>
              <DialogDescription>
                Review and respond to this user appeal
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-6 py-4">
              {/* Appeal Overview */}
              <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                <div className="col-span-2 flex justify-between items-center border-b pb-2">
                  <h3 className="text-lg font-medium">Appeal Overview</h3>
                  {getStatusBadge(selectedAppeal.status)}
                </div>
                
                <div className="flex items-center space-x-2">
                  <User className="h-4 w-4 text-gray-500" />
                  <span className="text-sm text-gray-500">User:</span>
                  <span className="text-sm font-medium">{selectedAppeal.userName}</span>
                </div>
                
                <div className="flex items-center space-x-2">
                  <AlertTriangle className="h-4 w-4 text-gray-500" />
                  <span className="text-sm text-gray-500">Type:</span>
                  <span className="text-sm">{getTypeBadge(selectedAppeal.type)}</span>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Calendar className="h-4 w-4 text-gray-500" />
                  <span className="text-sm text-gray-500">Appeal Date:</span>
                  <span className="text-sm">{formatDate(selectedAppeal.appealDate)}</span>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Calendar className="h-4 w-4 text-gray-500" />
                  <span className="text-sm text-gray-500">Original Action Date:</span>
                  <span className="text-sm">{formatDate(selectedAppeal.originalActionDate)}</span>
                </div>
              </div>
              
              {/* Appeal Content */}
              <div className="space-y-3">
                <h3 className="text-md font-medium">Appeal Reason</h3>
                <div className="p-3 border rounded-md bg-gray-50">
                  <p className="text-sm font-medium">{selectedAppeal.reason}</p>
                </div>
                
                <h3 className="text-md font-medium">Appeal Description</h3>
                <div className="p-3 border rounded-md bg-gray-50">
                  <p className="text-sm">{selectedAppeal.description}</p>
                </div>
                
                {selectedAppeal.attachments.length > 0 && (
                  <div className="space-y-1">
                    <h3 className="text-md font-medium">Attachments</h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedAppeal.attachments.map((attachment, index) => (
                        <Button key={index} variant="outline" size="sm" className="text-xs">
                          <Archive className="mr-1 h-3 w-3" />
                          {attachment}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}
                
                {selectedAppeal.reviewNotes && (
                  <div className="space-y-1">
                    <h3 className="text-md font-medium">Previous Review Notes</h3>
                    <div className="p-3 border rounded-md bg-gray-50">
                      <p className="text-sm italic">{selectedAppeal.reviewNotes}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        By {selectedAppeal.reviewerName} on {formatDate(selectedAppeal.reviewDate)}
                      </p>
                    </div>
                  </div>
                )}
              </div>
              
              {/* Response Form */}
              <div className="space-y-3 border-t pt-3">
                <h3 className="text-md font-medium">Appeal Response</h3>
                
                {(selectedAppeal.status === AppealStatus.PENDING || selectedAppeal.status === AppealStatus.IN_REVIEW) && (
                  <>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Assign to Moderator</label>
                      <Select value={assignedTo} onValueChange={setAssignedTo}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select moderator" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="">Unassigned</SelectItem>
                          {moderators.map((moderator) => (
                            <SelectItem key={moderator.id} value={moderator.id}>
                              {moderator.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="mt-1"
                        onClick={assignAppeal}
                        disabled={!assignedTo || assignedTo === selectedAppeal.reviewerId}
                      >
                        Assign
                      </Button>
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Response Notes</label>
                      <Textarea
                        value={responseNotes}
                        onChange={(e) => setResponseNotes(e.target.value)}
                        placeholder="Enter your decision and reasoning..."
                        rows={4}
                      />
                    </div>
                    
                    <div className="flex justify-end space-x-2">
                      <Button 
                        variant="destructive" 
                        onClick={() => updateAppealStatus(AppealStatus.REJECTED)}
                        disabled={!responseNotes.trim()}
                      >
                        <XCircle className="mr-2 h-4 w-4" />
                        Reject Appeal
                      </Button>
                      <Button 
                        variant="default" 
                        onClick={() => updateAppealStatus(AppealStatus.APPROVED)}
                        disabled={!responseNotes.trim()}
                      >
                        <CheckCircle className="mr-2 h-4 w-4" />
                        Approve Appeal
                      </Button>
                    </div>
                  </>
                )}
                
                {selectedAppeal.status !== AppealStatus.PENDING && selectedAppeal.status !== AppealStatus.IN_REVIEW && (
                  <div className="p-3 border rounded-md bg-gray-50">
                    <div className="flex items-center space-x-2 mb-2">
                      {selectedAppeal.status === AppealStatus.APPROVED ? (
                        <CheckCircle className="h-5 w-5 text-green-500" />
                      ) : (
                        <XCircle className="h-5 w-5 text-red-500" />
                      )}
                      <span className="font-medium">
                        {selectedAppeal.status === AppealStatus.APPROVED ? "Appeal Approved" : "Appeal Rejected"}
                      </span>
                    </div>
                    <p className="text-sm">{selectedAppeal.decision}</p>
                    <p className="text-xs text-gray-500 mt-2">
                      Decision by {selectedAppeal.reviewerName} on {formatDate(selectedAppeal.reviewDate)}
                    </p>
                  </div>
                )}
              </div>
            </div>
            
            <DialogFooter>
              {(selectedAppeal.status === AppealStatus.PENDING || selectedAppeal.status === AppealStatus.IN_REVIEW) && (
                <Button 
                  variant="outline" 
                  onClick={() => updateAppealStatus(AppealStatus.ESCALATED)}
                >
                  Escalate to Senior Moderator
                </Button>
              )}
              <Button onClick={() => setIsAppealDetailOpen(false)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default AppealManagementSystem; 