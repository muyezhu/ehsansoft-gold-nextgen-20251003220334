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
import { AlertCircle, CheckCircle, Search, Shield, Clock, Flag, Eye, RefreshCw, Filter, MessageSquare, XCircle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

// Types for content moderation
interface ContentItem {
  id: string;
  contentType: 'comment' | 'review' | 'post' | 'profile' | 'image';
  title: string;
  excerpt: string;
  authorId: string;
  authorName: string;
  submittedAt: Date;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'pending' | 'approved' | 'rejected' | 'flagged';
  flagReason?: string;
  flaggedBy?: string;
  flaggedAt?: Date;
  moderatedBy?: string;
  moderatedAt?: Date;
  score?: number; // Automated risk score
  keywords?: string[];
}

interface ContentModerationQueueProps {
  className?: string;
}

export function ContentModerationQueue({ className }: ContentModerationQueueProps) {
  const [activeTab, setActiveTab] = useState<string>('pending');
  const [contentItems, setContentItems] = useState<ContentItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [contentTypeFilter, setContentTypeFilter] = useState<string>('all');
  const [selectedItem, setSelectedItem] = useState<ContentItem | null>(null);

  // Fetch content items for moderation
  useEffect(() => {
    fetchContentItems();
  }, []);

  // Apply filters when they change
  useEffect(() => {
    if (contentItems.length > 0) {
      applyFilters();
    }
  }, [contentItems, activeTab, searchQuery, priorityFilter, contentTypeFilter]);

  // Fetch content items (mock implementation)
  const fetchContentItems = async () => {
    setLoading(true);
    try {
      // In a real implementation, this would be an API call
      // Mock data for demonstration
      await new Promise(resolve => setTimeout(resolve, 800));
      
      const mockItems: ContentItem[] = generateMockContentItems(20);
      setContentItems(mockItems);
    } catch (error) {
      console.error('Error fetching content items:', error);
    } finally {
      setLoading(false);
    }
  };

  // Generate mock content items
  const generateMockContentItems = (count: number): ContentItem[] => {
    const contentTypes: ('comment' | 'review' | 'post' | 'profile' | 'image')[] = 
      ['comment', 'review', 'post', 'profile', 'image'];
    const priorities: ('low' | 'medium' | 'high' | 'urgent')[] = 
      ['low', 'medium', 'high', 'urgent'];
    const statuses: ('pending' | 'approved' | 'rejected' | 'flagged')[] = 
      ['pending', 'approved', 'rejected', 'flagged'];
    
    const flagReasons = [
      'Inappropriate content',
      'Spam',
      'Harassment',
      'Hate speech',
      'Misinformation',
      'Violence',
      'Fraud',
    ];
    
    const items: ContentItem[] = [];
    
    for (let i = 0; i < count; i++) {
      const contentType = contentTypes[Math.floor(Math.random() * contentTypes.length)];
      const priority = priorities[Math.floor(Math.random() * priorities.length)];
      const status = i < count * 0.6 ? 'pending' : statuses[Math.floor(Math.random() * statuses.length)];
      
      const submittedAt = new Date();
      submittedAt.setDate(submittedAt.getDate() - Math.floor(Math.random() * 7));
      
      let flaggedAt: Date | undefined;
      let moderatedAt: Date | undefined;
      
      if (status === 'flagged') {
        flaggedAt = new Date(submittedAt);
        flaggedAt.setHours(flaggedAt.getHours() + Math.floor(Math.random() * 24));
      }
      
      if (status === 'approved' || status === 'rejected') {
        moderatedAt = new Date(submittedAt);
        moderatedAt.setHours(moderatedAt.getHours() + Math.floor(Math.random() * 48));
      }
      
      const item: ContentItem = {
        id: `CONTENT-${10000 + i}`,
        contentType,
        title: getContentTitle(contentType, i),
        excerpt: getContentExcerpt(contentType, i),
        authorId: `USR-${1000 + Math.floor(Math.random() * 1000)}`,
        authorName: `User ${1000 + Math.floor(Math.random() * 1000)}`,
        submittedAt,
        priority,
        status,
        score: Math.floor(Math.random() * 100),
        keywords: ['gold', 'trading', 'price', 'market'].slice(0, Math.floor(Math.random() * 4))
      };
      
      if (status === 'flagged') {
        item.flagReason = flagReasons[Math.floor(Math.random() * flagReasons.length)];
        item.flaggedBy = `USR-${1000 + Math.floor(Math.random() * 1000)}`;
        item.flaggedAt = flaggedAt;
      }
      
      if (status === 'approved' || status === 'rejected') {
        item.moderatedBy = `MOD-${100 + Math.floor(Math.random() * 100)}`;
        item.moderatedAt = moderatedAt;
      }
      
      items.push(item);
    }
    
    return items;
  };

  // Helper functions for mock content generation
  const getContentTitle = (contentType: string, index: number): string => {
    switch(contentType) {
      case 'comment':
        return `Comment on "Gold price forecast for Q3"`;
      case 'review':
        return `Review of trading experience #${index + 1}`;
      case 'post':
        return `Market analysis: Gold trends in ${2023 + Math.floor(index / 4)}`;
      case 'profile':
        return `User profile update`;
      case 'image':
        return `Product image upload`;
      default:
        return `Content item #${index + 1}`;
    }
  };
  
  const getContentExcerpt = (contentType: string, index: number): string => {
    switch(contentType) {
      case 'comment':
        return `I think the price will definitely ${Math.random() > 0.5 ? 'increase' : 'decrease'} in the coming months due to market conditions...`;
      case 'review':
        return `The trading experience was ${Math.random() > 0.5 ? 'excellent' : 'terrible'}. The platform is ${Math.random() > 0.5 ? 'easy to use' : 'confusing'} and the customer service is ${Math.random() > 0.5 ? 'helpful' : 'unresponsive'}...`;
      case 'post':
        return `In this analysis, we'll look at the key factors affecting gold prices in the coming quarter. Market indicators suggest a ${Math.random() > 0.5 ? 'bullish' : 'bearish'} trend...`;
      case 'profile':
        return `Profile information updated including bio, contact information, and preferences.`;
      case 'image':
        return `Image uploaded for product listing verification.`;
      default:
        return `Content excerpt for item #${index + 1}`;
    }
  };

  // Apply filters based on current state
  const applyFilters = () => {
    let filtered = contentItems;
    
    // Filter by status tab
    filtered = filtered.filter(item => {
      if (activeTab === 'pending') return item.status === 'pending';
      if (activeTab === 'flagged') return item.status === 'flagged';
      if (activeTab === 'approved') return item.status === 'approved';
      if (activeTab === 'rejected') return item.status === 'rejected';
      return true; // 'all' tab
    });
    
    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(item =>
        item.title.toLowerCase().includes(query) ||
        item.excerpt.toLowerCase().includes(query) ||
        item.authorName.toLowerCase().includes(query) ||
        (item.keywords && item.keywords.some(k => k.toLowerCase().includes(query)))
      );
    }
    
    // Filter by priority
    if (priorityFilter !== 'all') {
      filtered = filtered.filter(item => item.priority === priorityFilter);
    }
    
    // Filter by content type
    if (contentTypeFilter !== 'all') {
      filtered = filtered.filter(item => item.contentType === contentTypeFilter);
    }
    
    // Sort based on priority and date
    filtered.sort((a, b) => {
      const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };
      const aPriority = priorityOrder[a.priority] || 4;
      const bPriority = priorityOrder[b.priority] || 4;
      
      if (aPriority !== bPriority) {
        return aPriority - bPriority;
      }
      
      // If same priority, sort by date (newest first)
      return b.submittedAt.getTime() - a.submittedAt.getTime();
    });
    
    setFilteredItems(filtered);
  };

  // Handle content action (approve, reject, flag)
  const handleContentAction = (item: ContentItem, action: 'approve' | 'reject' | 'flag') => {
    const updatedItems = contentItems.map(i => {
      if (i.id === item.id) {
        const updatedItem = { ...i };
        updatedItem.status = action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'flagged';
        updatedItem.moderatedBy = 'MOD-CURRENT';
        updatedItem.moderatedAt = new Date();
        return updatedItem;
      }
      return i;
    });
    
    setContentItems(updatedItems);
    setSelectedItem(null);
  };

  // Reset all filters
  const resetFilters = () => {
    setSearchQuery('');
    setPriorityFilter('all');
    setContentTypeFilter('all');
  };

  // Get badge variant for priority
  const getPriorityBadgeVariant = (priority: string) => {
    switch(priority) {
      case 'urgent': return 'destructive';
      case 'high': return 'destructive';
      case 'medium': return 'outline';
      case 'low': return 'secondary';
      default: return 'outline';
    }
  };

  // Get badge variant for status
  const getStatusBadgeVariant = (status: string) => {
    switch(status) {
      case 'pending': return 'outline';
      case 'approved': return 'success';
      case 'rejected': return 'destructive';
      case 'flagged': return 'warning';
      default: return 'outline';
    }
  };

  // Get icon for content type
  const getContentTypeIcon = (contentType: string) => {
    switch(contentType) {
      case 'comment': return <MessageSquare className="h-4 w-4" />;
      case 'review': return <CheckCircle className="h-4 w-4" />;
      case 'post': return <AlertCircle className="h-4 w-4" />;
      case 'profile': return <Eye className="h-4 w-4" />;
      case 'image': return <Flag className="h-4 w-4" />;
      default: return null;
    }
  };

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center">
            <Shield className="mr-2 h-6 w-6" />
            Content Moderation Queue
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={fetchContentItems}
            className="flex items-center"
          >
            <RefreshCw className="h-4 w-4 mr-1" />
            Refresh
          </Button>
        </CardTitle>
        <CardDescription>
          Review and moderate user-generated content across the platform
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search content, authors, keywords..."
              className="pl-8"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <div className="flex flex-wrap gap-2">
            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="w-[130px]">
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priorities</SelectItem>
                <SelectItem value="urgent">Urgent</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={contentTypeFilter} onValueChange={setContentTypeFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Content Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="comment">Comments</SelectItem>
                <SelectItem value="review">Reviews</SelectItem>
                <SelectItem value="post">Posts</SelectItem>
                <SelectItem value="profile">Profiles</SelectItem>
                <SelectItem value="image">Images</SelectItem>
              </SelectContent>
            </Select>
            
            {(searchQuery || priorityFilter !== 'all' || contentTypeFilter !== 'all') && (
              <Button variant="ghost" size="sm" onClick={resetFilters} className="flex items-center">
                <Filter className="h-4 w-4 mr-1" />
                Reset Filters
              </Button>
            )}
          </div>
        </div>
        
        <Tabs defaultValue="pending" value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-4">
            <TabsTrigger value="pending">
              Pending
              <Badge variant="outline" className="ml-2">
                {contentItems.filter(i => i.status === 'pending').length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="flagged">
              Flagged
              <Badge variant="outline" className="ml-2">
                {contentItems.filter(i => i.status === 'flagged').length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="approved">Approved</TabsTrigger>
            <TabsTrigger value="rejected">Rejected</TabsTrigger>
            <TabsTrigger value="all">All</TabsTrigger>
          </TabsList>
          
          <div>
            {loading ? (
              <div className="flex justify-center py-10">Loading content moderation queue...</div>
            ) : filteredItems.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Content</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Author</TableHead>
                    <TableHead>Submitted</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredItems.map(item => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div className="font-medium">{item.title}</div>
                        <div className="text-sm text-muted-foreground truncate max-w-xs">
                          {item.excerpt}
                        </div>
                        {item.keywords && item.keywords.length > 0 && (
                          <div className="flex gap-1 mt-1">
                            {item.keywords.map(keyword => (
                              <Badge key={keyword} variant="secondary" className="text-xs">
                                {keyword}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          {getContentTypeIcon(item.contentType)}
                          <span className="capitalize">{item.contentType}</span>
                        </div>
                      </TableCell>
                      <TableCell>{item.authorName}</TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span>{formatDistanceToNow(item.submittedAt, { addSuffix: true })}</span>
                          {item.status === 'flagged' && item.flaggedAt && (
                            <span className="text-xs text-yellow-500">
                              Flagged {formatDistanceToNow(item.flaggedAt, { addSuffix: true })}
                            </span>
                          )}
                          {(item.status === 'approved' || item.status === 'rejected') && item.moderatedAt && (
                            <span className="text-xs text-muted-foreground">
                              Moderated {formatDistanceToNow(item.moderatedAt, { addSuffix: true })}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getPriorityBadgeVariant(item.priority)}>
                          {item.priority.toUpperCase()}
                        </Badge>
                        {item.status !== 'pending' && (
                          <Badge variant={getStatusBadgeVariant(item.status)} className="ml-2">
                            {item.status}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="outline" size="sm" onClick={() => setSelectedItem(item)}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          
                          {(item.status === 'pending' || item.status === 'flagged') && (
                            <>
                              <Button 
                                variant="default" 
                                size="sm" 
                                onClick={() => handleContentAction(item, 'approve')}
                                className="bg-green-600 hover:bg-green-700"
                              >
                                <CheckCircle className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="destructive" 
                                size="sm" 
                                onClick={() => handleContentAction(item, 'reject')}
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
            ) : (
              <div className="flex justify-center py-10 text-muted-foreground">
                No content items found
              </div>
            )}
          </div>
        </Tabs>
        
        {selectedItem && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-4xl max-h-[90vh] overflow-auto">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {getContentTypeIcon(selectedItem.contentType)}
                    <span className="capitalize">{selectedItem.contentType}</span>
                    <Badge variant={getStatusBadgeVariant(selectedItem.status)} className="ml-2">
                      {selectedItem.status}
                    </Badge>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setSelectedItem(null)}>
                    ✕
                  </Button>
                </CardTitle>
                <CardDescription>
                  Item ID: {selectedItem.id} | Submitted {formatDistanceToNow(selectedItem.submittedAt, { addSuffix: true })}
                </CardDescription>
              </CardHeader>
              
              <CardContent className="space-y-4">
                <div>
                  <h3 className="text-lg font-medium">{selectedItem.title}</h3>
                  <p className="mt-2">{selectedItem.excerpt}</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border rounded-md p-4">
                  <div>
                    <h4 className="font-medium mb-2">Content Information</h4>
                    <dl className="space-y-1">
                      <div className="flex justify-between">
                        <dt className="text-muted-foreground">Author:</dt>
                        <dd>{selectedItem.authorName} ({selectedItem.authorId})</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted-foreground">Priority:</dt>
                        <dd>
                          <Badge variant={getPriorityBadgeVariant(selectedItem.priority)}>
                            {selectedItem.priority.toUpperCase()}
                          </Badge>
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted-foreground">Risk Score:</dt>
                        <dd className={`font-medium ${selectedItem.score && selectedItem.score > 70 ? 'text-red-500' : selectedItem.score && selectedItem.score > 40 ? 'text-yellow-500' : 'text-green-500'}`}>
                          {selectedItem.score}/100
                        </dd>
                      </div>
                      {selectedItem.keywords && selectedItem.keywords.length > 0 && (
                        <div className="flex justify-between">
                          <dt className="text-muted-foreground">Keywords:</dt>
                          <dd>
                            <div className="flex gap-1">
                              {selectedItem.keywords.map(keyword => (
                                <Badge key={keyword} variant="secondary" className="text-xs">
                                  {keyword}
                                </Badge>
                              ))}
                            </div>
                          </dd>
                        </div>
                      )}
                    </dl>
                  </div>
                  
                  <div>
                    <h4 className="font-medium mb-2">Moderation History</h4>
                    <dl className="space-y-1">
                      {selectedItem.status === 'flagged' && (
                        <>
                          <div className="flex justify-between">
                            <dt className="text-muted-foreground">Flagged By:</dt>
                            <dd>{selectedItem.flaggedBy}</dd>
                          </div>
                          <div className="flex justify-between">
                            <dt className="text-muted-foreground">Flag Reason:</dt>
                            <dd>{selectedItem.flagReason}</dd>
                          </div>
                          {selectedItem.flaggedAt && (
                            <div className="flex justify-between">
                              <dt className="text-muted-foreground">Flagged At:</dt>
                              <dd>{selectedItem.flaggedAt.toLocaleString()}</dd>
                            </div>
                          )}
                        </>
                      )}
                      
                      {(selectedItem.status === 'approved' || selectedItem.status === 'rejected') && (
                        <>
                          <div className="flex justify-between">
                            <dt className="text-muted-foreground">Moderated By:</dt>
                            <dd>{selectedItem.moderatedBy}</dd>
                          </div>
                          {selectedItem.moderatedAt && (
                            <div className="flex justify-between">
                              <dt className="text-muted-foreground">Moderated At:</dt>
                              <dd>{selectedItem.moderatedAt.toLocaleString()}</dd>
                            </div>
                          )}
                        </>
                      )}
                    </dl>
                  </div>
                </div>
                
                <div>
                  <h4 className="font-medium mb-2">Moderation Notes</h4>
                  <textarea 
                    className="w-full min-h-[100px] p-2 border rounded-md"
                    placeholder="Add moderation notes here..."
                  ></textarea>
                </div>
              </CardContent>
              
              <CardFooter className="flex justify-between">
                <Button variant="outline" onClick={() => setSelectedItem(null)}>
                  Cancel
                </Button>
                
                <div className="flex gap-2">
                  {(selectedItem.status === 'pending' || selectedItem.status === 'flagged') && (
                    <>
                      <Button 
                        variant="default" 
                        onClick={() => handleContentAction(selectedItem, 'approve')}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        <CheckCircle className="h-4 w-4 mr-2" /> Approve
                      </Button>
                      <Button 
                        variant="destructive" 
                        onClick={() => handleContentAction(selectedItem, 'reject')}
                      >
                        <XCircle className="h-4 w-4 mr-2" /> Reject
                      </Button>
                    </>
                  )}
                </div>
              </CardFooter>
            </Card>
          </div>
        )}
      </CardContent>
      
      <CardFooter className="border-t pt-6 flex justify-between flex-wrap gap-2">
        <div className="text-sm text-muted-foreground">
          Showing {filteredItems.length} of {contentItems.length} content items
        </div>
        
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={resetFilters}>
            Reset Filters
          </Button>
          <Button variant="default" size="sm" onClick={fetchContentItems}>
            Refresh Queue
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}

export default ContentModerationQueue; 