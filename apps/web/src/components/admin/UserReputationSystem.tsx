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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toast } from "@/components/ui/use-toast";
import { 
  Users, Search, Filter, ChevronUp, ChevronDown, 
  Shield, AlertTriangle, Settings, Eye, BarChart, 
  TrendingUp, TrendingDown, History, ThumbsUp, ThumbsDown 
} from 'lucide-react';

// Types for user reputation
interface UserReputationData {
  userId: string;
  userName: string;
  email: string;
  reputationScore: number;
  reputationLevel: ReputationLevel;
  joinDate: Date;
  activity: {
    totalPosts: number;
    approvedPosts: number;
    flaggedPosts: number;
    rejectedPosts: number;
  };
  reputationHistory: ReputationHistoryEntry[];
  lastUpdated: Date;
}

interface ReputationHistoryEntry {
  date: Date;
  score: number;
  reason: string;
  change: number;
}

enum ReputationLevel {
  NEW = 'new',
  BASIC = 'basic',
  TRUSTED = 'trusted',
  ESTABLISHED = 'established',
  EXEMPLARY = 'exemplary',
  RESTRICTED = 'restricted',
  SUSPENDED = 'suspended',
}

interface ReputationThreshold {
  level: ReputationLevel;
  minScore: number;
  color: string;
  privileges: string[];
}

interface UserReputationSystemProps {
  onUserReputationUpdate?: (userId: string, newScore: number, reason: string) => void;
}

const UserReputationSystem: React.FC<UserReputationSystemProps> = ({
  onUserReputationUpdate,
}) => {
  const [users, setUsers] = useState<UserReputationData[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [levelFilter, setLevelFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("reputationScore");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [selectedUser, setSelectedUser] = useState<UserReputationData | null>(null);
  const [manualAdjustmentAmount, setManualAdjustmentAmount] = useState<number>(0);
  const [manualAdjustmentReason, setManualAdjustmentReason] = useState<string>("");

  // Load user reputation data (mock data for now)
  useEffect(() => {
    const fetchData = async () => {
      try {
        // This would be an API call in a real implementation
        setUsers(generateMockUserData());
        setIsLoading(false);
      } catch (error) {
        console.error("Error fetching user reputation data:", error);
        toast({
          title: "Error",
          description: "Failed to load user reputation data. Please try again.",
          variant: "destructive",
        });
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  // Filter and sort users
  const filteredAndSortedUsers = React.useMemo(() => {
    // First filter the users
    const filtered = users.filter((user) => {
      const matchesSearch = 
        searchTerm === "" || 
        user.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.userId.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesLevel = 
        levelFilter === "all" || 
        user.reputationLevel === levelFilter;
      
      return matchesSearch && matchesLevel;
    });

    // Then sort the filtered users
    return [...filtered].sort((a, b) => {
      let valueA: any;
      let valueB: any;

      // Determine which property to sort by
      switch (sortBy) {
        case "userName":
          valueA = a.userName.toLowerCase();
          valueB = b.userName.toLowerCase();
          break;
        case "reputationScore":
          valueA = a.reputationScore;
          valueB = b.reputationScore;
          break;
        case "joinDate":
          valueA = new Date(a.joinDate).getTime();
          valueB = new Date(b.joinDate).getTime();
          break;
        case "activity.totalPosts":
          valueA = a.activity.totalPosts;
          valueB = b.activity.totalPosts;
          break;
        default:
          valueA = a[sortBy as keyof UserReputationData];
          valueB = b[sortBy as keyof UserReputationData];
      }

      // Perform the actual comparison based on sort direction
      if (sortDirection === "asc") {
        return valueA > valueB ? 1 : -1;
      } else {
        return valueA < valueB ? 1 : -1;
      }
    });
  }, [users, searchTerm, levelFilter, sortBy, sortDirection]);

  // Handle manual reputation adjustment
  const handleReputationAdjustment = () => {
    if (!selectedUser) return;
    
    if (!manualAdjustmentReason.trim()) {
      toast({
        title: "Error",
        description: "Please provide a reason for the adjustment.",
        variant: "destructive",
      });
      return;
    }

    const newScore = Math.max(0, Math.min(100, selectedUser.reputationScore + manualAdjustmentAmount));
    
    // Update the user's reputation score
    const updatedUsers = users.map(user => 
      user.userId === selectedUser.userId 
        ? {
            ...user,
            reputationScore: newScore,
            reputationLevel: getReputationLevelForScore(newScore),
            reputationHistory: [
              {
                date: new Date(),
                score: newScore,
                reason: manualAdjustmentReason,
                change: manualAdjustmentAmount,
              },
              ...user.reputationHistory,
            ],
            lastUpdated: new Date(),
          }
        : user
    );
    
    setUsers(updatedUsers);
    setSelectedUser(updatedUsers.find(user => user.userId === selectedUser.userId) || null);
    setManualAdjustmentAmount(0);
    setManualAdjustmentReason("");
    
    if (onUserReputationUpdate) {
      onUserReputationUpdate(selectedUser.userId, newScore, manualAdjustmentReason);
    }
    
    toast({
      title: "Reputation Updated",
      description: `${selectedUser.userName}'s reputation has been updated to ${newScore}.`,
      variant: "default",
    });
  };

  // Generate mock user data
  const generateMockUserData = (): UserReputationData[] => {
    const mockUsers: UserReputationData[] = [];
    
    const reputationLevels = Object.values(ReputationLevel);
    
    for (let i = 1; i <= 50; i++) {
      const score = Math.floor(Math.random() * 101); // 0 to 100
      const level = getReputationLevelForScore(score);
      
      const joinDate = new Date();
      joinDate.setDate(joinDate.getDate() - Math.floor(Math.random() * 1000)); // Random join date within last ~3 years
      
      const approvedPosts = Math.floor(Math.random() * 100);
      const flaggedPosts = Math.floor(Math.random() * 20);
      const rejectedPosts = Math.floor(Math.random() * 10);
      const totalPosts = approvedPosts + flaggedPosts + rejectedPosts;
      
      // Generate some reputation history
      const historyEntries: ReputationHistoryEntry[] = [];
      let currentScore = score;
      
      for (let j = 0; j < 5; j++) {
        const date = new Date();
        date.setDate(date.getDate() - j * 7); // Weekly entries
        
        const change = Math.floor(Math.random() * 11) - 5; // -5 to +5
        const previousScore = Math.max(0, Math.min(100, currentScore - change));
        
        const reasons = [
          "Post approved by moderator",
          "Post flagged for review",
          "Post rejected for violating guidelines",
          "Positive user feedback",
          "Negative user feedback",
          "Regular activity bonus",
          "Inactivity penalty",
          "Manual adjustment by admin",
        ];
        
        historyEntries.push({
          date,
          score: currentScore,
          reason: reasons[Math.floor(Math.random() * reasons.length)],
          change,
        });
        
        currentScore = previousScore;
      }
      
      mockUsers.push({
        userId: `user-${i}`,
        userName: `User${i}`,
        email: `user${i}@example.com`,
        reputationScore: score,
        reputationLevel: level,
        joinDate,
        activity: {
          totalPosts,
          approvedPosts,
          flaggedPosts,
          rejectedPosts,
        },
        reputationHistory: historyEntries,
        lastUpdated: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000), // Within last week
      });
    }
    
    return mockUsers;
  };

  // Map reputation score to level
  const getReputationLevelForScore = (score: number): ReputationLevel => {
    if (score < 0) return ReputationLevel.SUSPENDED;
    if (score < 10) return ReputationLevel.NEW;
    if (score < 30) return ReputationLevel.BASIC;
    if (score < 50) return ReputationLevel.TRUSTED;
    if (score < 75) return ReputationLevel.ESTABLISHED;
    return ReputationLevel.EXEMPLARY;
  };

  // Reputation thresholds configuration
  const reputationThresholds: ReputationThreshold[] = [
    {
      level: ReputationLevel.SUSPENDED,
      minScore: -1,
      color: "bg-red-500",
      privileges: ["No posting privileges", "Account under review"],
    },
    {
      level: ReputationLevel.NEW,
      minScore: 0,
      color: "bg-gray-400",
      privileges: ["Basic posting", "Limited comments"],
    },
    {
      level: ReputationLevel.BASIC,
      minScore: 10,
      color: "bg-blue-400",
      privileges: ["Regular posting", "Comment on all posts"],
    },
    {
      level: ReputationLevel.TRUSTED,
      minScore: 30,
      color: "bg-green-400",
      privileges: ["Fewer content reviews", "Report other content"],
    },
    {
      level: ReputationLevel.ESTABLISHED,
      minScore: 50,
      color: "bg-purple-400",
      privileges: ["Minimal content reviews", "Flag suspicious content"],
    },
    {
      level: ReputationLevel.EXEMPLARY,
      minScore: 75,
      color: "bg-yellow-400",
      privileges: ["No pre-moderation", "Content prioritization"],
    },
  ];

  // Get the reputation level name with proper formatting
  const getFormattedLevelName = (level: ReputationLevel): string => {
    return level
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  };

  // Get badge color based on reputation level
  const getReputationBadge = (level: ReputationLevel) => {
    switch (level) {
      case ReputationLevel.NEW:
        return <Badge variant="outline" className="bg-gray-100">New</Badge>;
      case ReputationLevel.BASIC:
        return <Badge variant="outline" className="bg-blue-100">Basic</Badge>;
      case ReputationLevel.TRUSTED:
        return <Badge variant="outline" className="bg-green-100">Trusted</Badge>;
      case ReputationLevel.ESTABLISHED:
        return <Badge variant="outline" className="bg-purple-100">Established</Badge>;
      case ReputationLevel.EXEMPLARY:
        return <Badge variant="outline" className="bg-yellow-100">Exemplary</Badge>;
      case ReputationLevel.RESTRICTED:
        return <Badge variant="outline" className="bg-orange-100">Restricted</Badge>;
      case ReputationLevel.SUSPENDED:
        return <Badge variant="outline" className="bg-red-100">Suspended</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  // Format date helper
  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(date);
  };

  // Toggle sort direction and update sort column
  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortBy(column);
      setSortDirection("desc");
    }
  };

  // Render sort icon
  const renderSortIcon = (column: string) => {
    if (sortBy !== column) return null;
    
    return sortDirection === "asc" ? (
      <ChevronUp className="ml-1 h-4 w-4" />
    ) : (
      <ChevronDown className="ml-1 h-4 w-4" />
    );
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
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>User Reputation System</CardTitle>
          <CardDescription>
            Manage and monitor user reputation scores that determine content moderation levels
          </CardDescription>
          
          <div className="mt-4 flex flex-wrap gap-2 md:flex-nowrap">
            <div className="flex-1 min-w-[200px]">
              <Input
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full"
                icon={<Search className="h-4 w-4" />}
              />
            </div>
            
            <div className="min-w-[150px]">
              <Select value={levelFilter} onValueChange={setLevelFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Reputation Level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Levels</SelectItem>
                  {Object.values(ReputationLevel).map((level) => (
                    <SelectItem key={level} value={level}>
                      {getFormattedLevelName(level)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead 
                    className="cursor-pointer"
                    onClick={() => handleSort("userName")}
                  >
                    <div className="flex items-center">
                      User {renderSortIcon("userName")}
                    </div>
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer"
                    onClick={() => handleSort("reputationScore")}
                  >
                    <div className="flex items-center">
                      Reputation Score {renderSortIcon("reputationScore")}
                    </div>
                  </TableHead>
                  <TableHead>Level</TableHead>
                  <TableHead 
                    className="cursor-pointer"
                    onClick={() => handleSort("joinDate")}
                  >
                    <div className="flex items-center">
                      Join Date {renderSortIcon("joinDate")}
                    </div>
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer"
                    onClick={() => handleSort("activity.totalPosts")}
                  >
                    <div className="flex items-center">
                      Activity {renderSortIcon("activity.totalPosts")}
                    </div>
                  </TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAndSortedUsers.length > 0 ? (
                  filteredAndSortedUsers.map((user) => (
                    <TableRow 
                      key={user.userId} 
                      className={selectedUser?.userId === user.userId ? "bg-muted/50" : undefined}
                    >
                      <TableCell>
                        <div className="font-medium">{user.userName}</div>
                        <div className="text-xs text-muted-foreground">{user.email}</div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Progress value={user.reputationScore} className="h-2 w-20" />
                          <span>{user.reputationScore}</span>
                        </div>
                      </TableCell>
                      <TableCell>{getReputationBadge(user.reputationLevel)}</TableCell>
                      <TableCell>{formatDate(user.joinDate)}</TableCell>
                      <TableCell>
                        <div className="text-xs space-y-1">
                          <div className="flex justify-between">
                            <span>Total:</span>
                            <span>{user.activity.totalPosts}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-green-600">Approved:</span>
                            <span>{user.activity.approvedPosts}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-amber-600">Flagged:</span>
                            <span>{user.activity.flaggedPosts}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-red-600">Rejected:</span>
                            <span>{user.activity.rejectedPosts}</span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => setSelectedUser(selectedUser?.userId === user.userId ? null : user)}
                        >
                          <Eye className="mr-2 h-4 w-4" />
                          {selectedUser?.userId === user.userId ? "Hide" : "View"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-4">
                      No users found matching the search criteria.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Selected User Details */}
      {selectedUser && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Users className="mr-2 h-5 w-5" />
              User Profile: {selectedUser.userName}
            </CardTitle>
            <CardDescription>
              Detailed reputation information and history
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* User Stats */}
              <div className="space-y-4">
                <div className="rounded-lg border p-4">
                  <h3 className="text-lg font-medium mb-3">Reputation Overview</h3>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-sm font-medium">Current Score</span>
                        <span className="text-sm font-medium">{selectedUser.reputationScore}/100</span>
                      </div>
                      <Progress 
                        value={selectedUser.reputationScore} 
                        className="h-2" 
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <span className="text-sm text-gray-500">Reputation Level</span>
                        <div className="flex items-center mt-1">
                          {getReputationBadge(selectedUser.reputationLevel)}
                        </div>
                      </div>
                      <div>
                        <span className="text-sm text-gray-500">Last Updated</span>
                        <div className="text-sm mt-1">
                          {formatDate(selectedUser.lastUpdated)}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border p-4">
                  <h3 className="text-lg font-medium mb-3">Manual Adjustment</h3>
                  <div className="space-y-4">
                    <div className="flex items-center space-x-4">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => setManualAdjustmentAmount(manualAdjustmentAmount - 5)}
                        disabled={manualAdjustmentAmount <= -20}
                      >
                        <ThumbsDown className="mr-1 h-4 w-4" />
                        -5
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => setManualAdjustmentAmount(manualAdjustmentAmount - 1)}
                        disabled={manualAdjustmentAmount <= -20}
                      >
                        -1
                      </Button>
                      <div className="flex-1 text-center">
                        <span className={`text-lg font-bold ${manualAdjustmentAmount > 0 ? 'text-green-600' : manualAdjustmentAmount < 0 ? 'text-red-600' : ''}`}>
                          {manualAdjustmentAmount > 0 ? `+${manualAdjustmentAmount}` : manualAdjustmentAmount}
                        </span>
                      </div>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => setManualAdjustmentAmount(manualAdjustmentAmount + 1)}
                        disabled={manualAdjustmentAmount >= 20}
                      >
                        +1
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => setManualAdjustmentAmount(manualAdjustmentAmount + 5)}
                        disabled={manualAdjustmentAmount >= 20}
                      >
                        <ThumbsUp className="mr-1 h-4 w-4" />
                        +5
                      </Button>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Reason for Adjustment</label>
                      <Input
                        value={manualAdjustmentReason}
                        onChange={(e) => setManualAdjustmentReason(e.target.value)}
                        placeholder="Enter reason for adjustment"
                        className="mt-1"
                      />
                    </div>
                    <Button 
                      onClick={handleReputationAdjustment}
                      disabled={manualAdjustmentAmount === 0 || !manualAdjustmentReason.trim()}
                      className="w-full"
                    >
                      Apply Adjustment
                    </Button>
                  </div>
                </div>
              </div>

              {/* Reputation History */}
              <div className="rounded-lg border p-4">
                <h3 className="text-lg font-medium mb-3 flex items-center">
                  <History className="mr-2 h-4 w-4" />
                  Reputation History
                </h3>
                <div className="space-y-4 max-h-80 overflow-y-auto pr-2">
                  {selectedUser.reputationHistory.map((entry, index) => (
                    <div key={index} className="flex items-start border-b border-gray-100 pb-3">
                      <div className={`mt-1 rounded-full p-1 ${entry.change > 0 ? 'bg-green-100' : entry.change < 0 ? 'bg-red-100' : 'bg-gray-100'}`}>
                        {entry.change > 0 ? (
                          <TrendingUp className="h-4 w-4 text-green-600" />
                        ) : entry.change < 0 ? (
                          <TrendingDown className="h-4 w-4 text-red-600" />
                        ) : (
                          <div className="h-4 w-4" />
                        )}
                      </div>
                      <div className="ml-3 flex-1">
                        <div className="flex justify-between">
                          <span className="text-sm font-medium">
                            {entry.change > 0 ? `+${entry.change}` : entry.change}
                          </span>
                          <span className="text-xs text-gray-500">
                            {formatDate(entry.date)}
                          </span>
                        </div>
                        <p className="text-sm">{entry.reason}</p>
                        <p className="text-xs text-gray-500">New score: {entry.score}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Reputation Levels Reference */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Shield className="mr-2 h-5 w-5" />
            Reputation Levels Reference
          </CardTitle>
          <CardDescription>
            Thresholds and privileges for each reputation level
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Level</TableHead>
                  <TableHead>Minimum Score</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Privileges</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reputationThresholds.map((threshold) => (
                  <TableRow key={threshold.level}>
                    <TableCell className="font-medium">
                      {getFormattedLevelName(threshold.level)}
                    </TableCell>
                    <TableCell>{threshold.minScore >= 0 ? threshold.minScore : "N/A"}</TableCell>
                    <TableCell>
                      <div className={`w-3 h-3 rounded-full ${threshold.color}`}></div>
                    </TableCell>
                    <TableCell>
                      <ul className="list-disc pl-5 text-sm">
                        {threshold.privileges.map((privilege, index) => (
                          <li key={index}>{privilege}</li>
                        ))}
                      </ul>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default UserReputationSystem; 