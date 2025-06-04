'use client';

import React, { useState, useEffect } from 'react';
import { 
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from '@/lib/dynamic-recharts';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from '@/components/ui/tabs';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { 
  Play, 
  Pause, 
  Plus, 
  BarChart2, 
  PieChart as PieChartIcon, 
  Trophy, 
  Users, 
  MousePointer, 
  CheckCircle2, 
  Filter, 
  Download, 
  RefreshCw, 
  Clock, 
  Calendar, 
  Info, 
  AlertTriangle, 
  CheckCircle, 
  X, 
  ChevronDown, 
  MoreHorizontal,
  Edit,
  Copy,
  Trash,
  Eye
} from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/use-toast';

import { 
  ExperimentStatus, 
  EXPERIMENTS,
  ExperimentConfig, 
  Variant, 
  getExperimentResults, 
  calculateImprovement, 
  isSignificantlyBetter, 
  getWinningVariant 
} from '@/lib/ab-testing';

// Type definitions
interface ExperimentResult {
  experimentId: string;
  variantId: string;
  metrics: Record<string, number>;
  userCount: number;
  conversionRate?: number;
  significanceLevel?: number;
}

interface ExperimentResultsData {
  [variantId: string]: ExperimentResult;
}

// Helper formatter for percentage
const formatPercent = (value: number) => `${value.toFixed(2)}%`;

// Generate colors for variants
const VARIANT_COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff8042', '#a4de6c'];

export function ABTestingDashboard() {
  const [activeTab, setActiveTab] = useState<string>('active');
  const [selectedExperiment, setSelectedExperiment] = useState<ExperimentConfig | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [results, setResults] = useState<Record<string, ExperimentResultsData>>({});
  const [isLoadingResults, setIsLoadingResults] = useState<boolean>(false);
  const [newExperimentModalOpen, setNewExperimentModalOpen] = useState<boolean>(false);
  
  // Filter experiments based on active tab and search term
  const filteredExperiments = EXPERIMENTS.filter(experiment => {
    // Filter by status
    const statusMatch = activeTab === 'all' || 
      (activeTab === 'active' && experiment.status === ExperimentStatus.ACTIVE) ||
      (activeTab === 'paused' && experiment.status === ExperimentStatus.PAUSED) ||
      (activeTab === 'completed' && experiment.status === ExperimentStatus.COMPLETED) ||
      (activeTab === 'draft' && experiment.status === ExperimentStatus.DRAFT);
    
    // Filter by search term
    const searchMatch = !searchTerm || 
      experiment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      experiment.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (experiment.description && experiment.description.toLowerCase().includes(searchTerm.toLowerCase()));
    
    return statusMatch && searchMatch;
  });
  
  // Load experiment results
  useEffect(() => {
    if (selectedExperiment) {
      loadExperimentResults(selectedExperiment.id);
    }
  }, [selectedExperiment]);
  
  const loadExperimentResults = async (experimentId: string) => {
    setIsLoadingResults(true);
    try {
      const experimentResults = await getExperimentResults(experimentId);
      setResults(prev => ({
        ...prev,
        [experimentId]: experimentResults
      }));
    } catch (error) {
      console.error('Failed to load experiment results:', error);
      toast({
        title: 'Error',
        description: 'Failed to load experiment results',
        variant: 'destructive',
      });
    } finally {
      setIsLoadingResults(false);
    }
  };
  
  // Handle experiment selection
  const handleExperimentSelect = (experiment: ExperimentConfig) => {
    setSelectedExperiment(experiment);
  };
  
  // Toggle experiment status (active/paused)
  const toggleExperimentStatus = (experiment: ExperimentConfig) => {
    // In a real implementation, this would update the experiment status in the backend
    toast({
      title: 'Status Updated',
      description: `Experiment "${experiment.name}" is now ${experiment.status === ExperimentStatus.ACTIVE ? 'paused' : 'active'}.`,
    });
  };
  
  // Format experiment results for charts
  const formatResultsForChart = (experimentId: string) => {
    if (!results[experimentId]) return [];
    
    const experimentResults = results[experimentId];
    const experiment = EXPERIMENTS.find(exp => exp.id === experimentId);
    if (!experiment) return [];
    
    // Get the primary metric ID
    const primaryMetricId = experiment.winningCondition?.primaryMetricId || 
      experiment.metrics[0]?.id || '';
    
    return Object.entries(experimentResults).map(([variantId, result]) => {
      const variant = experiment.variants.find(v => v.id === variantId);
      return {
        name: variant?.name || variantId,
        value: result.metrics[primaryMetricId] || 0,
        userCount: result.userCount,
        conversionRate: result.conversionRate || 0
      };
    });
  };
  
  // Calculate significance and improvement
  const calculateMetrics = (experimentId: string, controlId: string, variantId: string, metricId: string) => {
    if (!results[experimentId]) return { significant: false, improvement: 0 };
    
    const experimentResults = results[experimentId];
    const controlResult = experimentResults[controlId];
    const variantResult = experimentResults[variantId];
    
    if (!controlResult || !variantResult) return { significant: false, improvement: 0 };
    
    const controlValue = controlResult.metrics[metricId] || 0;
    const variantValue = variantResult.metrics[metricId] || 0;
    
    const significant = isSignificantlyBetter(
      controlValue,
      controlResult.userCount,
      variantValue,
      variantResult.userCount,
      0.95 // 95% confidence
    );
    
    const improvement = calculateImprovement(
      controlValue,
      controlResult.userCount,
      variantValue,
      variantResult.userCount
    );
    
    return { significant, improvement };
  };
  
  // Get the winning variant for an experiment
  const getExperimentWinner = (experimentId: string) => {
    if (!results[experimentId]) return null;
    
    const experiment = EXPERIMENTS.find(exp => exp.id === experimentId);
    if (!experiment || !experiment.winningCondition) return null;
    
    return getWinningVariant(results[experimentId], experiment.winningCondition);
  };
  
  // Map status to badge variants
  const getStatusBadgeVariant = (status: ExperimentStatus) => {
    switch (status) {
      case ExperimentStatus.ACTIVE: return 'default';
      case ExperimentStatus.PAUSED: return 'secondary';
      case ExperimentStatus.COMPLETED: return 'success';
      case ExperimentStatus.DRAFT: return 'outline';
      default: return 'default';
    }
  };
  
  // Get status icon
  const getStatusIcon = (status: ExperimentStatus) => {
    switch (status) {
      case ExperimentStatus.ACTIVE: return <Play className="h-4 w-4" />;
      case ExperimentStatus.PAUSED: return <Pause className="h-4 w-4" />;
      case ExperimentStatus.COMPLETED: return <CheckCircle className="h-4 w-4" />;
      case ExperimentStatus.DRAFT: return <Edit className="h-4 w-4" />;
      default: return null;
    }
  };
  
  // Handle creating a new experiment
  const handleCreateExperiment = () => {
    setNewExperimentModalOpen(true);
  };
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">A/B Testing</h2>
          <p className="text-muted-foreground">
            Create, manage and analyze UI experiments for optimization
          </p>
        </div>
        <Button onClick={handleCreateExperiment}>
          <Plus className="mr-2 h-4 w-4" />
          New Experiment
        </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1 space-y-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-lg font-medium">Experiments</h3>
            <div className="relative w-full max-w-[180px]">
              <Input
                placeholder="Search experiments..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
              <Filter className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            </div>
          </div>
          
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid grid-cols-5 mb-4">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="active">Active</TabsTrigger>
              <TabsTrigger value="paused">Paused</TabsTrigger>
              <TabsTrigger value="completed">Done</TabsTrigger>
              <TabsTrigger value="draft">Draft</TabsTrigger>
            </TabsList>
            
            <TabsContent value={activeTab} className="mt-0">
              <Card>
                <ScrollArea className="h-[600px]">
                  <div className="space-y-1 p-2">
                    {filteredExperiments.length === 0 ? (
                      <div className="text-center p-4 text-muted-foreground">
                        No experiments found
                      </div>
                    ) : (
                      filteredExperiments.map((experiment) => (
                        <div 
                          key={experiment.id}
                          className={`p-3 rounded-md hover:bg-muted cursor-pointer ${selectedExperiment?.id === experiment.id ? 'bg-muted' : ''}`}
                          onClick={() => handleExperimentSelect(experiment)}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="font-medium">{experiment.name}</div>
                              <div className="text-sm text-muted-foreground">
                                {experiment.variants.length} variants • {experiment.metrics.length} metrics
                              </div>
                            </div>
                            <Badge variant={getStatusBadgeVariant(experiment.status)}>
                              {getStatusIcon(experiment.status)}
                              <span className="ml-1">{experiment.status}</span>
                            </Badge>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
        
        <div className="md:col-span-2 space-y-6">
          {!selectedExperiment ? (
            <Card className="flex flex-col items-center justify-center h-full p-6">
              <BarChart2 className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No Experiment Selected</h3>
              <p className="text-center text-muted-foreground mb-4">
                Select an experiment from the list on the left to view its details and results.
              </p>
              <Button onClick={handleCreateExperiment}>
                <Plus className="mr-2 h-4 w-4" />
                Create New Experiment
              </Button>
            </Card>
          ) : (
            <>
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>{selectedExperiment.name}</CardTitle>
                      <CardDescription>
                        {selectedExperiment.description || 'No description provided'}
                      </CardDescription>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Badge variant={getStatusBadgeVariant(selectedExperiment.status)}>
                        {getStatusIcon(selectedExperiment.status)}
                        <span className="ml-1">{selectedExperiment.status}</span>
                      </Badge>
                      
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem>
                            <Edit className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <Copy className="mr-2 h-4 w-4" />
                            Duplicate
                          </DropdownMenuItem>
                          {selectedExperiment.status === ExperimentStatus.ACTIVE ? (
                            <DropdownMenuItem onClick={() => toggleExperimentStatus(selectedExperiment)}>
                              <Pause className="mr-2 h-4 w-4" />
                              Pause
                            </DropdownMenuItem>
                          ) : selectedExperiment.status === ExperimentStatus.PAUSED ? (
                            <DropdownMenuItem onClick={() => toggleExperimentStatus(selectedExperiment)}>
                              <Play className="mr-2 h-4 w-4" />
                              Resume
                            </DropdownMenuItem>
                          ) : null}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem>
                            <Trash className="mr-2 h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <div className="flex flex-col p-4 border rounded-md">
                      <span className="text-sm text-muted-foreground">Start Date</span>
                      <span className="text-lg font-medium">{selectedExperiment.startDate.toLocaleDateString()}</span>
                    </div>
                    
                    <div className="flex flex-col p-4 border rounded-md">
                      <span className="text-sm text-muted-foreground">End Date</span>
                      <span className="text-lg font-medium">
                        {selectedExperiment.endDate ? selectedExperiment.endDate.toLocaleDateString() : 'Ongoing'}
                      </span>
                    </div>
                    
                    <div className="flex flex-col p-4 border rounded-md">
                      <span className="text-sm text-muted-foreground">Sample Size</span>
                      <span className="text-lg font-medium">
                        {selectedExperiment.sampleSize ? 
                          `${selectedExperiment.sampleSize.toLocaleString()} users` : 
                          'No limit'
                        }
                      </span>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-sm font-medium mb-2">Variants</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {selectedExperiment.variants.map((variant, index) => (
                          <div 
                            key={variant.id} 
                            className="flex items-center justify-between p-3 border rounded-md"
                            style={{ borderLeftColor: VARIANT_COLORS[index % VARIANT_COLORS.length], borderLeftWidth: 4 }}
                          >
                            <div>
                              <div className="font-medium">{variant.name}</div>
                              <div className="text-sm text-muted-foreground">
                                {variant.isControl ? 'Control' : 'Variant'} • {variant.weight}% traffic
                              </div>
                            </div>
                            {results[selectedExperiment.id] && 
                              results[selectedExperiment.id][variant.id] && 
                              selectedExperiment.winningCondition && (
                              <Badge 
                                variant={getExperimentWinner(selectedExperiment.id) === variant.id ? 'success' : 'outline'}
                              >
                                {getExperimentWinner(selectedExperiment.id) === variant.id && (
                                  <Trophy className="h-3 w-3 mr-1" />
                                )}
                                {results[selectedExperiment.id][variant.id].userCount} users
                              </Badge>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <div>
                      <h4 className="text-sm font-medium mb-2">Metrics</h4>
                      <div className="space-y-2">
                        {selectedExperiment.metrics.map((metric) => (
                          <div key={metric.id} className="flex items-center justify-between p-3 border rounded-md">
                            <div>
                              <div className="font-medium">{metric.name}</div>
                              <div className="text-sm text-muted-foreground">
                                {metric.type}{metric.weight ? ` • Weight: ${metric.weight}` : ''}
                              </div>
                            </div>
                            {selectedExperiment.winningCondition?.primaryMetricId === metric.id && (
                              <Badge variant="default">Primary Metric</Badge>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Results</CardTitle>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => loadExperimentResults(selectedExperiment.id)}
                      disabled={isLoadingResults}
                    >
                      {isLoadingResults ? (
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <RefreshCw className="h-4 w-4 mr-2" />
                      )}
                      Refresh
                    </Button>
                  </div>
                  <CardDescription>
                    Comparison of variants and their performance metrics
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {isLoadingResults ? (
                    <div className="space-y-4">
                      <Skeleton className="h-[250px] w-full" />
                      <Skeleton className="h-8 w-full" />
                      <Skeleton className="h-8 w-full" />
                      <Skeleton className="h-8 w-full" />
                    </div>
                  ) : !results[selectedExperiment.id] ? (
                    <div className="text-center p-6">
                      <BarChart2 className="h-10 w-10 mx-auto text-muted-foreground mb-4" />
                      <h3 className="text-lg font-medium mb-2">No Results Available</h3>
                      <p className="text-muted-foreground mb-4">
                        No data is available for this experiment yet. Check back later or refresh.
                      </p>
                      <Button
                        onClick={() => loadExperimentResults(selectedExperiment.id)}
                      >
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Load Results
                      </Button>
                    </div>
                  ) : (
                    <>
                      <div className="h-[250px] mb-6">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={formatResultsForChart(selectedExperiment.id)}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="name" />
                            <YAxis />
                            <Tooltip />
                            <Bar 
                              dataKey="value" 
                              name={selectedExperiment.metrics.find(m => 
                                m.id === selectedExperiment.winningCondition?.primaryMetricId
                              )?.name || 'Value'} 
                              fill="#8884d8"
                            >
                              {formatResultsForChart(selectedExperiment.id).map((entry, index) => (
                                <Cell 
                                  key={`cell-${index}`} 
                                  fill={VARIANT_COLORS[index % VARIANT_COLORS.length]} 
                                />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                      
                      <div className="mt-4">
                        <h4 className="font-medium mb-2">Performance Comparison</h4>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Variant</TableHead>
                              <TableHead>Users</TableHead>
                              <TableHead>Conversion Rate</TableHead>
                              <TableHead>Improvement</TableHead>
                              <TableHead>Significance</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {selectedExperiment.variants.map((variant, index) => {
                              const controlVariant = selectedExperiment.variants.find(v => v.isControl) || selectedExperiment.variants[0];
                              const primaryMetricId = selectedExperiment.winningCondition?.primaryMetricId || selectedExperiment.metrics[0]?.id;
                              const experimentResults = results[selectedExperiment.id];
                              const variantResult = experimentResults?.[variant.id];
                              
                              if (!variantResult || !experimentResults || !primaryMetricId) return null;
                              
                              const { significant, improvement } = variant.isControl ? 
                                { significant: false, improvement: 0 } : 
                                calculateMetrics(
                                  selectedExperiment.id, 
                                  controlVariant.id, 
                                  variant.id, 
                                  primaryMetricId
                                );
                              
                              const isWinner = getExperimentWinner(selectedExperiment.id) === variant.id;
                              
                              return (
                                <TableRow key={variant.id}>
                                  <TableCell>
                                    <div className="flex items-center">
                                      <div
                                        className="w-3 h-3 rounded-full mr-2"
                                        style={{ backgroundColor: VARIANT_COLORS[index % VARIANT_COLORS.length] }}
                                      />
                                      <span>{variant.name}</span>
                                      {variant.isControl && (
                                        <Badge variant="outline" className="ml-2">Control</Badge>
                                      )}
                                      {isWinner && (
                                        <Badge variant="success" className="ml-2">
                                          <Trophy className="h-3 w-3 mr-1" />
                                          Winner
                                        </Badge>
                                      )}
                                    </div>
                                  </TableCell>
                                  <TableCell>{variantResult.userCount.toLocaleString()}</TableCell>
                                  <TableCell>
                                    {variantResult.conversionRate ? 
                                      formatPercent(variantResult.conversionRate * 100) : 
                                      formatPercent((variantResult.metrics[primaryMetricId] / variantResult.userCount) * 100)
                                    }
                                  </TableCell>
                                  <TableCell>
                                    {variant.isControl ? (
                                      <span className="text-muted-foreground">Baseline</span>
                                    ) : (
                                      <span className={improvement > 0 ? 'text-green-500' : improvement < 0 ? 'text-red-500' : ''}>
                                        {improvement > 0 ? '+' : ''}{formatPercent(improvement)}
                                      </span>
                                    )}
                                  </TableCell>
                                  <TableCell>
                                    {variant.isControl ? (
                                      <span className="text-muted-foreground">-</span>
                                    ) : significant ? (
                                      <Badge variant="success">Significant</Badge>
                                    ) : (
                                      <Badge variant="outline">Not significant</Badge>
                                    )}
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </div>
                    </>
                  )}
                </CardContent>
                <CardFooter>
                  <div className="w-full flex justify-between">
                    <Button variant="outline">
                      <Download className="h-4 w-4 mr-2" />
                      Export Data
                    </Button>
                    
                    {results[selectedExperiment.id] && 
                      getExperimentWinner(selectedExperiment.id) && 
                      selectedExperiment.status === ExperimentStatus.ACTIVE && (
                      <Button>
                        <Trophy className="h-4 w-4 mr-2" />
                        Declare Winner
                      </Button>
                    )}
                  </div>
                </CardFooter>
              </Card>
            </>
          )}
        </div>
      </div>
      
      {/* New Experiment Modal placeholder (would be implemented as a proper modal component) */}
      {newExperimentModalOpen && (
        <Card className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-background p-6 rounded-lg w-full max-w-2xl">
            <h3 className="text-lg font-medium mb-4">New A/B Test Experiment</h3>
            <p className="text-muted-foreground mb-4">
              This is a placeholder for the new experiment form. In a real implementation,
              this would be a proper modal with a form to create a new A/B test.
            </p>
            <Button onClick={() => setNewExperimentModalOpen(false)}>Close</Button>
          </div>
        </Card>
      )}
    </div>
  );
} 