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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  BarChart, PieChart, LineChart,
  BarChart2, PieChart as PieChartIcon, LineChart as LineChartIcon,
  Download, Calendar, Search, ChevronUp, ChevronDown,
  Clock, CheckCircle, XCircle, AlertTriangle, User, Filter
} from 'lucide-react';
import Image from 'next/image'; // Added import
import { toast } from "@/components/ui/use-toast";

// Types for moderator performance metrics
interface ModeratorPerformance {
  moderatorId: string;
  moderatorName: string;
  avatar: string;
  itemsModerated: number;
  averageTimePerItem: number; // in seconds
  approvalRate: number;
  rejectionRate: number;
  escalationRate: number;
  accuracyScore: number;
  overturns: number;
  actionsPerHour: number;
  lastActive: Date;
  recentActivity: {
    date: Date;
    count: number;
  }[];
}

interface PerformanceTimeframe {
  label: string;
  value: 'day' | 'week' | 'month' | 'quarter' | 'year';
}

interface ModeratorPerformanceMetricsProps {
  onExportData?: (format: 'csv' | 'pdf') => void;
}

const ModeratorPerformanceMetrics: React.FC<ModeratorPerformanceMetricsProps> = ({
  onExportData,
}) => {
  const [moderators, setModerators] = useState<ModeratorPerformance[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedTimeframe, setSelectedTimeframe] = useState<'day' | 'week' | 'month' | 'quarter' | 'year'>('month');
  const [sortBy, setSortBy] = useState<string>("itemsModerated");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  // Available timeframes
  const timeframes: PerformanceTimeframe[] = [
    { label: 'Last 24 Hours', value: 'day' },
    { label: 'Last 7 Days', value: 'week' },
    { label: 'Last 30 Days', value: 'month' },
    { label: 'Last Quarter', value: 'quarter' },
    { label: 'Last Year', value: 'year' },
  ];

  // Load moderator data (mock data for now)
  useEffect(() => {
    const fetchData = async () => {
      try {
        // This would be an API call in a real implementation
        setModerators(generateMockData());
        setIsLoading(false);
      } catch (error) {
        console.error("Error fetching moderator performance data:", error);
        toast({
          title: "Error",
          description: "Failed to load moderator performance data. Please try again.",
          variant: "destructive",
        });
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  // Generate mock data for testing
  const generateMockData = (): ModeratorPerformance[] => {
    const mockModerators: ModeratorPerformance[] = [];
    
    const moderatorNames = [
      "John Smith",
      "Emma Johnson",
      "Michael Brown",
      "Sarah Davis",
      "Daniel Wilson",
      "Olivia Miller",
      "James Taylor",
      "Sophia Anderson",
      "Benjamin Thomas",
      "Ava Martinez",
    ];
    
    // Generate activity data for the last 30 days
    const generateRecentActivity = () => {
      const activity = [];
      const today = new Date();
      
      for (let i = 29; i >= 0; i--) {
        const date = new Date();
        date.setDate(today.getDate() - i);
        
        activity.push({
          date,
          count: Math.floor(Math.random() * 30) + 1, // 1-30 actions per day
        });
      }
      
      return activity;
    };
    
    for (let i = 0; i < moderatorNames.length; i++) {
      const itemsModerated = Math.floor(Math.random() * 500) + 100; // 100-600
      const approvalRate = Math.random() * 0.4 + 0.5; // 50-90%
      const escalationRate = Math.random() * 0.1; // 0-10%
      const rejectionRate = 1 - approvalRate - escalationRate;
      
      mockModerators.push({
        moderatorId: `mod-${i + 1}`,
        moderatorName: moderatorNames[i],
        avatar: `https://randomuser.me/api/portraits/${i % 2 === 0 ? 'men' : 'women'}/${i + 1}.jpg`,
        itemsModerated,
        averageTimePerItem: Math.floor(Math.random() * 60) + 20, // 20-80 seconds
        approvalRate,
        rejectionRate,
        escalationRate,
        accuracyScore: Math.random() * 0.15 + 0.84, // 84-99%
        overturns: Math.floor(Math.random() * 20), // 0-20
        actionsPerHour: Math.random() * 15 + 5, // 5-20
        lastActive: new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000), // Within last 24 hours
        recentActivity: generateRecentActivity(),
      });
    }
    
    return mockModerators;
  };

  // Filter moderators based on search term
  const filteredModerators = moderators.filter((moderator) =>
    moderator.moderatorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    moderator.moderatorId.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Sort moderators
  const sortedModerators = [...filteredModerators].sort((a, b) => {
    let valueA: any = a[sortBy as keyof ModeratorPerformance];
    let valueB: any = b[sortBy as keyof ModeratorPerformance];
    
    // Handle nested properties
    if (sortBy === "recentActivity.count") {
      valueA = a.recentActivity.reduce((sum, activity) => sum + activity.count, 0);
      valueB = b.recentActivity.reduce((sum, activity) => sum + activity.count, 0);
    }
    
    if (sortDirection === "asc") {
      return valueA > valueB ? 1 : -1;
    } else {
      return valueA < valueB ? 1 : -1;
    }
  });

  // Handle sorting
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

  // Calculate team averages
  const calculateTeamAverages = () => {
    if (moderators.length === 0) return null;
    
    return {
      itemsModerated: moderators.reduce((sum, mod) => sum + mod.itemsModerated, 0) / moderators.length,
      averageTimePerItem: moderators.reduce((sum, mod) => sum + mod.averageTimePerItem, 0) / moderators.length,
      approvalRate: moderators.reduce((sum, mod) => sum + mod.approvalRate, 0) / moderators.length,
      rejectionRate: moderators.reduce((sum, mod) => sum + mod.rejectionRate, 0) / moderators.length,
      escalationRate: moderators.reduce((sum, mod) => sum + mod.escalationRate, 0) / moderators.length,
      accuracyScore: moderators.reduce((sum, mod) => sum + mod.accuracyScore, 0) / moderators.length,
      actionsPerHour: moderators.reduce((sum, mod) => sum + mod.actionsPerHour, 0) / moderators.length,
    };
  };

  const teamAverages = calculateTeamAverages();

  // Format percentage for display
  const formatPercentage = (value: number) => {
    return `${(value * 100).toFixed(1)}%`;
  };

  // Format date for display
  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  // Handle export button click
  const handleExport = (format: 'csv' | 'pdf') => {
    if (onExportData) {
      onExportData(format);
    } else {
      toast({
        title: `Export ${format.toUpperCase()}`,
        description: `Data would be exported in ${format.toUpperCase()} format in a real implementation.`,
        variant: "default",
      });
    }
  };

  // Get color class based on value comparison to team average
  const getComparisonColorClass = (value: number, average: number, higherIsBetter: boolean = true) => {
    const threshold = 0.1; // 10% difference
    const percentDiff = Math.abs(value - average) / average;
    
    if (percentDiff < threshold) return "text-gray-700"; // Close to average
    
    if (higherIsBetter) {
      return value > average ? "text-green-600" : "text-red-600";
    } else {
      return value < average ? "text-green-600" : "text-red-600";
    }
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
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
            <div>
              <CardTitle className="flex items-center">
                <BarChart2 className="mr-2 h-5 w-5" />
                Moderator Performance Metrics
              </CardTitle>
              <CardDescription>
                Track and analyze moderation team efficiency and accuracy
              </CardDescription>
            </div>
            
            <div className="flex mt-4 sm:mt-0 space-x-2">
              <Button variant="outline" size="sm" onClick={() => handleExport('csv')}>
                <Download className="mr-2 h-4 w-4" />
                Export CSV
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleExport('pdf')}>
                <Download className="mr-2 h-4 w-4" />
                Export PDF
              </Button>
            </div>
          </div>
          
          <div className="mt-4 flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4 items-start sm:items-center">
            <div className="flex-1">
              <Input
                placeholder="Search moderators..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full"
                icon={<Search className="h-4 w-4" />}
              />
            </div>
            
            <div className="flex space-x-2 overflow-x-auto pb-2 w-full sm:w-auto">
              {timeframes.map((timeframe) => (
                <Button
                  key={timeframe.value}
                  variant={selectedTimeframe === timeframe.value ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedTimeframe(timeframe.value)}
                >
                  {timeframe.label}
                </Button>
              ))}
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* Summary Cards */}
          {teamAverages && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="p-4">
                  <CardTitle className="text-sm text-gray-500">Avg. Items Moderated</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold">{teamAverages.itemsModerated.toFixed(0)}</div>
                  <p className="text-xs text-gray-500">per moderator ({selectedTimeframe})</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="p-4">
                  <CardTitle className="text-sm text-gray-500">Avg. Time per Item</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold">{teamAverages.averageTimePerItem.toFixed(0)}s</div>
                  <p className="text-xs text-gray-500">team average ({selectedTimeframe})</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="p-4">
                  <CardTitle className="text-sm text-gray-500">Team Accuracy</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold">{formatPercentage(teamAverages.accuracyScore)}</div>
                  <p className="text-xs text-gray-500">of decisions correct ({selectedTimeframe})</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="p-4">
                  <CardTitle className="text-sm text-gray-500">Actions per Hour</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold">{teamAverages.actionsPerHour.toFixed(1)}</div>
                  <p className="text-xs text-gray-500">team average ({selectedTimeframe})</p>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Moderator Table */}
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Moderator</TableHead>
                    <TableHead 
                      className="cursor-pointer"
                      onClick={() => handleSort("itemsModerated")}
                    >
                      <div className="flex items-center">
                        Items Moderated {renderSortIcon("itemsModerated")}
                      </div>
                    </TableHead>
                    <TableHead 
                      className="cursor-pointer"
                      onClick={() => handleSort("averageTimePerItem")}
                    >
                      <div className="flex items-center">
                        Avg. Time {renderSortIcon("averageTimePerItem")}
                      </div>
                    </TableHead>
                    <TableHead 
                      className="cursor-pointer"
                      onClick={() => handleSort("accuracyScore")}
                    >
                      <div className="flex items-center">
                        Accuracy {renderSortIcon("accuracyScore")}
                      </div>
                    </TableHead>
                    <TableHead>Distribution</TableHead>
                    <TableHead 
                      className="cursor-pointer"
                      onClick={() => handleSort("actionsPerHour")}
                    >
                      <div className="flex items-center">
                        Actions/Hr {renderSortIcon("actionsPerHour")}
                      </div>
                    </TableHead>
                    <TableHead>Last Active</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedModerators.length > 0 ? (
                    sortedModerators.map((moderator) => (
                      <TableRow key={moderator.moderatorId}>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <div className="h-8 w-8 rounded-full overflow-hidden relative"> {/* Added relative for NextImage fill or if using fixed with layout=responsive (though not used here) */}
                              {/* TODO: Add 'randomuser.me' to next.config.js image domains */}
                              <Image
                                src={moderator.avatar} 
                                alt={moderator.moderatorName} 
                                width={32} // from h-8 w-8
                                height={32}
                                className="object-cover" // Ensures the image covers the space, rounded-full is on parent
                              />
                            </div>
                            <div>
                              <div className="font-medium">{moderator.moderatorName}</div>
                              <div className="text-xs text-gray-500">{moderator.moderatorId}</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className={getComparisonColorClass(
                            moderator.itemsModerated, 
                            teamAverages!.itemsModerated
                          )}>
                            {moderator.itemsModerated}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className={getComparisonColorClass(
                            moderator.averageTimePerItem, 
                            teamAverages!.averageTimePerItem,
                            false // Lower is better
                          )}>
                            {moderator.averageTimePerItem}s
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Progress 
                              value={moderator.accuracyScore * 100} 
                              className="h-2 w-16"
                            />
                            <span className={getComparisonColorClass(
                              moderator.accuracyScore, 
                              teamAverages!.accuracyScore
                            )}>
                              {formatPercentage(moderator.accuracyScore)}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-1">
                            <div className="h-2 bg-green-500 rounded-l-full" style={{ width: `${moderator.approvalRate * 100}px` }}></div>
                            <div className="h-2 bg-red-500" style={{ width: `${moderator.rejectionRate * 100}px` }}></div>
                            <div className="h-2 bg-amber-500 rounded-r-full" style={{ width: `${moderator.escalationRate * 100}px` }}></div>
                          </div>
                          <div className="flex justify-between text-xs mt-1">
                            <span>{formatPercentage(moderator.approvalRate)}</span>
                            <span>{formatPercentage(moderator.rejectionRate)}</span>
                            <span>{formatPercentage(moderator.escalationRate)}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className={getComparisonColorClass(
                            moderator.actionsPerHour, 
                            teamAverages!.actionsPerHour
                          )}>
                            {moderator.actionsPerHour.toFixed(1)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">{formatDate(moderator.lastActive)}</div>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-4">
                        No moderators found matching the search criteria.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Action Distribution Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center">
                  <PieChartIcon className="mr-2 h-4 w-4" />
                  Team Action Distribution
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64 flex items-center justify-center">
                  <div className="text-center text-gray-500">
                    <div className="flex items-center justify-center space-x-6">
                      <div className="flex flex-col items-center">
                        <div className="relative w-32 h-32">
                          <div className="absolute inset-0 rounded-full border-8 border-green-500 border-r-red-500 border-b-amber-500 transform -rotate-45"></div>
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-24 h-24 rounded-full bg-white"></div>
                          </div>
                        </div>
                        <div className="mt-4 space-y-2">
                          <div className="flex items-center">
                            <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                            <span>Approved: {formatPercentage(teamAverages?.approvalRate || 0)}</span>
                          </div>
                          <div className="flex items-center">
                            <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
                            <span>Rejected: {formatPercentage(teamAverages?.rejectionRate || 0)}</span>
                          </div>
                          <div className="flex items-center">
                            <div className="w-3 h-3 bg-amber-500 rounded-full mr-2"></div>
                            <span>Escalated: {formatPercentage(teamAverages?.escalationRate || 0)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Performance Over Time Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center">
                  <LineChartIcon className="mr-2 h-4 w-4" />
                  Team Performance Trend
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64 flex items-center justify-center">
                  <div className="w-full h-full flex flex-col justify-between">
                    <div className="relative flex-1">
                      {/* Simplified chart visualization */}
                      <div className="absolute inset-0 flex items-end">
                        <div className="w-full flex items-end space-x-1">
                          {sortedModerators[0]?.recentActivity.slice(-14).map((day, index) => (
                            <div key={index} className="flex-1 flex flex-col items-center">
                              <div 
                                className="w-full bg-blue-500 rounded-t-sm" 
                                style={{ height: `${(day.count / 30) * 100}%` }}
                              ></div>
                            </div>
                          ))}
                        </div>
                      </div>
                      
                      {/* Y-axis labels */}
                      <div className="absolute inset-y-0 left-0 flex flex-col justify-between text-xs text-gray-500">
                        <span>30</span>
                        <span>20</span>
                        <span>10</span>
                        <span>0</span>
                      </div>
                    </div>
                    
                    {/* X-axis labels */}
                    <div className="flex justify-between text-xs text-gray-500 mt-2">
                      <span>{formatDate(new Date(Date.now() - 14 * 24 * 60 * 60 * 1000))}</span>
                      <span>{formatDate(new Date())}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </CardContent>
        
        <CardFooter className="flex justify-between">
          <div className="text-sm text-gray-500">
            Data for {selectedTimeframe === 'day' ? 'last 24 hours' : 
              selectedTimeframe === 'week' ? 'last 7 days' : 
              selectedTimeframe === 'month' ? 'last 30 days' : 
              selectedTimeframe === 'quarter' ? 'last quarter' : 'last year'}
          </div>
          <div className="text-sm text-gray-500">
            Updated: {formatDate(new Date())}
          </div>
        </CardFooter>
      </Card>
    </div>
  );
};

export default ModeratorPerformanceMetrics; 