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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import { toast } from "@/components/ui/use-toast";
import {
  BarChart,
  LineChart,
  PieChart,
  Zap,
  Shield,
  Settings,
  AlertTriangle,
  Bot,
  Eye,
  Database,
  Save,
  RefreshCw,
  Info,
  HelpCircle,
  CheckCircle,
  PlusCircle,
  Trash2,
  XCircle,
} from "lucide-react";
import { ContentType, PriorityLevel } from './ContentModerationDashboard';

// Types for automated content scanning
interface ScanningConfig {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  confidenceThreshold: number;
  autoModerateAboveThreshold: boolean;
  contentTypesToScan: ContentType[];
  performanceMetrics: ScanningPerformanceMetrics;
  lastTrained: Date | null;
  lastUpdated: Date;
}

interface ScanningPerformanceMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  falsePositiveRate: number;
  falseNegativeRate: number;
  averageProcessingTime: number; // in milliseconds
  totalItemsScanned: number;
  itemsAutoModerated: number;
}

interface KeywordPattern {
  id: string;
  category: string;
  pattern: string;
  isRegex: boolean;
  priority: PriorityLevel;
  enabled: boolean;
  hitCount: number;
}

interface AutomatedContentScanningProps {
  onConfigUpdate?: (config: ScanningConfig) => void;
  onPatternCreate?: (pattern: KeywordPattern) => void;
  onPatternUpdate?: (id: string, pattern: KeywordPattern) => void;
  onPatternDelete?: (id: string) => void;
}

const AutomatedContentScanning: React.FC<AutomatedContentScanningProps> = ({
  onConfigUpdate,
  onPatternCreate,
  onPatternUpdate,
  onPatternDelete,
}) => {
  const [activeTab, setActiveTab] = useState<string>("settings");
  const [scanningConfig, setScanningConfig] = useState<ScanningConfig | null>(null);
  const [keywordPatterns, setKeywordPatterns] = useState<KeywordPattern[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [editingPattern, setEditingPattern] = useState<KeywordPattern | null>(null);
  const [isPatternDialogOpen, setIsPatternDialogOpen] = useState<boolean>(false);
  const [newPattern, setNewPattern] = useState<string>("");
  const [newCategory, setNewCategory] = useState<string>("");
  const [newIsRegex, setNewIsRegex] = useState<boolean>(false);
  const [newPriority, setNewPriority] = useState<PriorityLevel>(PriorityLevel.MEDIUM);
  const [thresholdValue, setThresholdValue] = useState<number>(80);
  const [autoModerate, setAutoModerate] = useState<boolean>(true);
  const [contentTypesEnabled, setContentTypesEnabled] = useState<Record<ContentType, boolean>>({
    [ContentType.COMMENT]: true,
    [ContentType.POST]: true,
    [ContentType.PROFILE]: true,
    [ContentType.MESSAGE]: true,
    [ContentType.REVIEW]: true,
  });

  // Load the configuration and keyword patterns (mock data for now)
  useEffect(() => {
    const fetchData = async () => {
      try {
        // These would be API calls in a real implementation
        setScanningConfig(generateMockConfig());
        setKeywordPatterns(generateMockPatterns());
        
        // Initialize state based on loaded config
        if (scanningConfig) {
          setThresholdValue(scanningConfig.confidenceThreshold);
          setAutoModerate(scanningConfig.autoModerateAboveThreshold);
          
          const contentTypes: Record<ContentType, boolean> = {
            [ContentType.COMMENT]: false,
            [ContentType.POST]: false,
            [ContentType.PROFILE]: false,
            [ContentType.MESSAGE]: false,
            [ContentType.REVIEW]: false,
          };
          
          scanningConfig.contentTypesToScan.forEach(type => {
            contentTypes[type] = true;
          });
          
          setContentTypesEnabled(contentTypes);
        }
        
        setIsLoading(false);
      } catch (error) {
        console.error("Error fetching scanning data:", error);
        toast({
          title: "Error",
          description: "Failed to load scanning configuration. Please try again.",
          variant: "destructive",
        });
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  // Save the configuration changes
  const saveConfigChanges = () => {
    if (!scanningConfig) return;
    
    const contentTypesToScan = Object.entries(contentTypesEnabled)
      .filter(([_, enabled]) => enabled)
      .map(([type]) => type as ContentType);
    
    const updatedConfig: ScanningConfig = {
      ...scanningConfig,
      confidenceThreshold: thresholdValue,
      autoModerateAboveThreshold: autoModerate,
      contentTypesToScan,
      lastUpdated: new Date(),
    };
    
    setScanningConfig(updatedConfig);
    
    if (onConfigUpdate) {
      onConfigUpdate(updatedConfig);
    }
    
    toast({
      title: "Configuration Saved",
      description: "The scanning configuration has been updated successfully.",
      variant: "default",
    });
  };

  // Handle keyword pattern creation
  const handleAddPattern = () => {
    if (!newPattern.trim()) {
      toast({
        title: "Error",
        description: "Pattern cannot be empty.",
        variant: "destructive",
      });
      return;
    }
    
    if (!newCategory.trim()) {
      toast({
        title: "Error",
        description: "Category cannot be empty.",
        variant: "destructive",
      });
      return;
    }
    
    const newKeywordPattern: KeywordPattern = {
      id: `pattern-${Math.random().toString(36).substr(2, 9)}`,
      category: newCategory,
      pattern: newPattern,
      isRegex: newIsRegex,
      priority: newPriority,
      enabled: true,
      hitCount: 0,
    };
    
    setKeywordPatterns([...keywordPatterns, newKeywordPattern]);
    setNewPattern("");
    setNewCategory("");
    setNewIsRegex(false);
    setNewPriority(PriorityLevel.MEDIUM);
    
    if (onPatternCreate) {
      onPatternCreate(newKeywordPattern);
    }
    
    toast({
      title: "Pattern Added",
      description: "The pattern has been added successfully.",
      variant: "default",
    });
  };

  // Handle keyword pattern deletion
  const handleDeletePattern = (id: string) => {
    setKeywordPatterns(keywordPatterns.filter(pattern => pattern.id !== id));
    
    if (onPatternDelete) {
      onPatternDelete(id);
    }
    
    toast({
      title: "Pattern Deleted",
      description: "The pattern has been deleted successfully.",
      variant: "default",
    });
  };

  // Handle toggling a pattern's enabled state
  const handleTogglePattern = (id: string, enabled: boolean) => {
    setKeywordPatterns(keywordPatterns.map(pattern => 
      pattern.id === id ? { ...pattern, enabled } : pattern
    ));
    
    if (onPatternUpdate) {
      const pattern = keywordPatterns.find(p => p.id === id);
      if (pattern) {
        onPatternUpdate(id, { ...pattern, enabled });
      }
    }
    
    toast({
      title: enabled ? "Pattern Enabled" : "Pattern Disabled",
      description: `The pattern has been ${enabled ? "enabled" : "disabled"} successfully.`,
      variant: "default",
    });
  };

  // Handle keyword pattern editing
  const openPatternDialog = (pattern?: KeywordPattern) => {
    if (pattern) {
      setEditingPattern(pattern);
      setNewPattern(pattern.pattern);
      setNewCategory(pattern.category);
      setNewIsRegex(pattern.isRegex);
      setNewPriority(pattern.priority);
    } else {
      setEditingPattern(null);
      setNewPattern("");
      setNewCategory("");
      setNewIsRegex(false);
      setNewPriority(PriorityLevel.MEDIUM);
    }
    
    setIsPatternDialogOpen(true);
  };

  // Save edited pattern
  const savePatternEdits = () => {
    if (!editingPattern) return;
    
    if (!newPattern.trim()) {
      toast({
        title: "Error",
        description: "Pattern cannot be empty.",
        variant: "destructive",
      });
      return;
    }
    
    if (!newCategory.trim()) {
      toast({
        title: "Error",
        description: "Category cannot be empty.",
        variant: "destructive",
      });
      return;
    }
    
    const updatedPattern: KeywordPattern = {
      ...editingPattern,
      category: newCategory,
      pattern: newPattern,
      isRegex: newIsRegex,
      priority: newPriority,
    };
    
    setKeywordPatterns(keywordPatterns.map(pattern => 
      pattern.id === editingPattern.id ? updatedPattern : pattern
    ));
    
    if (onPatternUpdate) {
      onPatternUpdate(editingPattern.id, updatedPattern);
    }
    
    setIsPatternDialogOpen(false);
    setEditingPattern(null);
    
    toast({
      title: "Pattern Updated",
      description: "The pattern has been updated successfully.",
      variant: "default",
    });
  };

  // Generate mock config data
  const generateMockConfig = (): ScanningConfig => {
    return {
      id: "config-1",
      name: "Default Scanning Configuration",
      description: "Default configuration for automated content scanning",
      enabled: true,
      confidenceThreshold: 80,
      autoModerateAboveThreshold: true,
      contentTypesToScan: [ContentType.COMMENT, ContentType.POST, ContentType.MESSAGE],
      performanceMetrics: {
        accuracy: 92.5,
        precision: 89.3,
        recall: 94.2,
        falsePositiveRate: 3.2,
        falseNegativeRate: 4.8,
        averageProcessingTime: 45, // milliseconds
        totalItemsScanned: 15642,
        itemsAutoModerated: 734,
      },
      lastTrained: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000), // 14 days ago
      lastUpdated: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
    };
  };

  // Generate mock pattern data
  const generateMockPatterns = (): KeywordPattern[] => {
    return [
      {
        id: "pattern-1",
        category: "Profanity",
        pattern: "\\b(bad_word1|bad_word2|bad_word3)\\b",
        isRegex: true,
        priority: PriorityLevel.HIGH,
        enabled: true,
        hitCount: 423,
      },
      {
        id: "pattern-2",
        category: "Contact Information",
        pattern: "\\b\\d{3}[-.]?\\d{3}[-.]?\\d{4}\\b",
        isRegex: true,
        priority: PriorityLevel.MEDIUM,
        enabled: true,
        hitCount: 156,
      },
      {
        id: "pattern-3",
        category: "External Links",
        pattern: "https?:\\/\\/(?!melligold\\.com)[\\w\\.-]+\\.[a-z]{2,}",
        isRegex: true,
        priority: PriorityLevel.LOW,
        enabled: true,
        hitCount: 789,
      },
      {
        id: "pattern-4",
        category: "Scam Keywords",
        pattern: "free money",
        isRegex: false,
        priority: PriorityLevel.CRITICAL,
        enabled: true,
        hitCount: 67,
      },
      {
        id: "pattern-5",
        category: "Phishing Attempts",
        pattern: "verify your account",
        isRegex: false,
        priority: PriorityLevel.HIGH,
        enabled: true,
        hitCount: 121,
      },
    ];
  };

  // Helper function for priority badges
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

  // Format date helper
  const formatDate = (date: Date | null) => {
    if (!date) return "Never";
    
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  // If still loading or no config, show loading state
  if (isLoading || !scanningConfig) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Tabs defaultValue={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid grid-cols-3 mb-4">
          <TabsTrigger value="settings">
            <Settings className="mr-2 h-4 w-4" />
            Configuration
          </TabsTrigger>
          <TabsTrigger value="patterns">
            <AlertTriangle className="mr-2 h-4 w-4" />
            Keyword Patterns
          </TabsTrigger>
          <TabsTrigger value="performance">
            <BarChart className="mr-2 h-4 w-4" />
            Performance
          </TabsTrigger>
        </TabsList>

        {/* Configuration Tab */}
        <TabsContent value="settings">
          <Card>
            <CardHeader>
              <CardTitle>Automated Scanning Configuration</CardTitle>
              <CardDescription>
                Configure how the automated scanning system detects and handles potentially problematic content
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <h4 className="text-base font-medium">Enable Automated Scanning</h4>
                  <p className="text-sm text-gray-500">
                    Turn on/off the automated content scanning system
                  </p>
                </div>
                <Switch
                  checked={scanningConfig.enabled}
                  onCheckedChange={(checked) => 
                    setScanningConfig({ ...scanningConfig, enabled: checked })
                  }
                />
              </div>

              <div className="space-y-3">
                <h4 className="text-base font-medium">Confidence Threshold</h4>
                <p className="text-sm text-gray-500">
                  Content with AI confidence score above this threshold may be automatically moderated
                </p>
                <div className="space-y-2">
                  <Slider
                    value={[thresholdValue]}
                    min={50}
                    max={99}
                    step={1}
                    onValueChange={(values) => setThresholdValue(values[0])}
                    disabled={!scanningConfig.enabled}
                  />
                  <div className="flex justify-between">
                    <span className="text-xs text-gray-500">50% (More false positives)</span>
                    <span className="text-sm font-medium">{thresholdValue}%</span>
                    <span className="text-xs text-gray-500">99% (More false negatives)</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <h4 className="text-base font-medium">Auto-Moderate Above Threshold</h4>
                  <p className="text-sm text-gray-500">
                    Automatically moderate content that scores above the confidence threshold
                  </p>
                </div>
                <Switch
                  checked={autoModerate}
                  onCheckedChange={setAutoModerate}
                  disabled={!scanningConfig.enabled}
                />
              </div>

              <div className="space-y-3">
                <h4 className="text-base font-medium">Content Types to Scan</h4>
                <p className="text-sm text-gray-500">
                  Select which types of content should be scanned
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(contentTypesEnabled).map(([type, enabled]) => (
                    <div key={type} className="flex items-center space-x-2">
                      <Switch
                        checked={enabled}
                        onCheckedChange={(checked) => 
                          setContentTypesEnabled({ ...contentTypesEnabled, [type]: checked })
                        }
                        disabled={!scanningConfig.enabled}
                      />
                      <span className="text-sm">
                        {type.charAt(0).toUpperCase() + type.slice(1)}s
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border p-4 space-y-3">
                <h4 className="text-base font-medium flex items-center">
                  <Bot className="mr-2 h-4 w-4" />
                  AI Model Training
                </h4>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">Last trained:</span>
                  <span className="text-sm">
                    {formatDate(scanningConfig.lastTrained)}
                  </span>
                </div>
                <Button disabled={!scanningConfig.enabled} className="w-full">
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Retrain Model with Latest Data
                </Button>
                <p className="text-xs text-gray-500">
                  Retraining can take up to 24 hours. During this time, the existing model will continue to operate.
                </p>
              </div>
            </CardContent>
            <CardFooter>
              <Button onClick={saveConfigChanges} disabled={!scanningConfig.enabled}>
                <Save className="mr-2 h-4 w-4" />
                Save Configuration
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>

        {/* Keyword Patterns Tab */}
        <TabsContent value="patterns">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Keyword and Pattern Alerting</CardTitle>
                  <CardDescription>
                    Manage keywords and regex patterns to detect potentially problematic content
                  </CardDescription>
                </div>
                <Dialog open={isPatternDialogOpen} onOpenChange={setIsPatternDialogOpen}>
                  <DialogTrigger asChild>
                    <Button onClick={() => openPatternDialog()}>
                      <PlusCircle className="mr-2 h-4 w-4" />
                      New Pattern
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[500px]">
                    <DialogHeader>
                      <DialogTitle>
                        {editingPattern ? "Edit Pattern" : "Add New Pattern"}
                      </DialogTitle>
                      <DialogDescription>
                        {editingPattern 
                          ? "Update an existing keyword or pattern for content alerts."
                          : "Add a new keyword or regex pattern for content scanning."}
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Category</label>
                        <Input
                          value={newCategory}
                          onChange={(e) => setNewCategory(e.target.value)}
                          placeholder="E.g., Profanity, Phishing, Contact Info"
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Pattern</label>
                        <Input
                          value={newPattern}
                          onChange={(e) => setNewPattern(e.target.value)}
                          placeholder={newIsRegex ? "\\b(word1|word2)\\b" : "keyword or phrase"}
                        />
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <Switch
                          checked={newIsRegex}
                          onCheckedChange={setNewIsRegex}
                        />
                        <span className="text-sm">This is a regex pattern</span>
                        <HelpCircle 
                          className="h-4 w-4 text-gray-400 cursor-help" 
                          title="Regular expressions allow for more complex pattern matching" 
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Priority</label>
                        <select
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                          value={newPriority}
                          onChange={(e) => setNewPriority(e.target.value as PriorityLevel)}
                        >
                          <option value={PriorityLevel.LOW}>Low</option>
                          <option value={PriorityLevel.MEDIUM}>Medium</option>
                          <option value={PriorityLevel.HIGH}>High</option>
                          <option value={PriorityLevel.CRITICAL}>Critical</option>
                        </select>
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setIsPatternDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button onClick={editingPattern ? savePatternEdits : handleAddPattern}>
                        {editingPattern ? "Save Changes" : "Add Pattern"}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="border rounded-md">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b bg-muted/50">
                        <th className="p-3 text-left font-medium">Category</th>
                        <th className="p-3 text-left font-medium">Pattern</th>
                        <th className="p-3 text-left font-medium">Type</th>
                        <th className="p-3 text-left font-medium">Priority</th>
                        <th className="p-3 text-left font-medium">Hits</th>
                        <th className="p-3 text-left font-medium">Status</th>
                        <th className="p-3 text-left font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {keywordPatterns.map((pattern, index) => (
                        <tr key={pattern.id} className={index % 2 === 0 ? "bg-white" : "bg-muted/20"}>
                          <td className="p-3">{pattern.category}</td>
                          <td className="p-3 font-mono text-sm">
                            {pattern.pattern.length > 20
                              ? `${pattern.pattern.substring(0, 20)}...`
                              : pattern.pattern}
                          </td>
                          <td className="p-3">
                            <Badge variant={pattern.isRegex ? "outline" : "secondary"}>
                              {pattern.isRegex ? "Regex" : "Keyword"}
                            </Badge>
                          </td>
                          <td className="p-3">{getPriorityBadge(pattern.priority)}</td>
                          <td className="p-3">{pattern.hitCount}</td>
                          <td className="p-3">
                            <div className="flex items-center space-x-2">
                              <Switch
                                checked={pattern.enabled}
                                onCheckedChange={(checked) => handleTogglePattern(pattern.id, checked)}
                              />
                              <span className={pattern.enabled ? "text-green-600" : "text-gray-500"}>
                                {pattern.enabled ? "Active" : "Inactive"}
                              </span>
                            </div>
                          </td>
                          <td className="p-3">
                            <div className="flex space-x-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => openPatternDialog(pattern)}
                                title="Edit pattern"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDeletePattern(pattern.id)}
                                title="Delete pattern"
                              >
                                <Trash2 className="h-4 w-4 text-red-500" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center space-x-2">
                  <Input
                    placeholder="Add new keyword or pattern..."
                    value={newPattern}
                    onChange={(e) => setNewPattern(e.target.value)}
                    className="flex-1"
                  />
                  <select
                    className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                  >
                    <option value="" disabled>Category</option>
                    <option value="Profanity">Profanity</option>
                    <option value="Phishing">Phishing</option>
                    <option value="Scam">Scam</option>
                    <option value="Contact Info">Contact Info</option>
                    <option value="External Links">External Links</option>
                    <option value="Custom">Custom...</option>
                  </select>
                  <Button onClick={handleAddPattern}>Add</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Performance Tab */}
        <TabsContent value="performance">
          <Card>
            <CardHeader>
              <CardTitle>Scanning Performance Metrics</CardTitle>
              <CardDescription>
                Monitor the effectiveness and accuracy of the content scanning system
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-6">
                  <div>
                    <h4 className="text-base font-medium mb-2">Accuracy Metrics</h4>
                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm font-medium">Overall Accuracy</span>
                          <span className="text-sm font-medium">
                            {scanningConfig.performanceMetrics.accuracy.toFixed(1)}%
                          </span>
                        </div>
                        <Progress 
                          value={scanningConfig.performanceMetrics.accuracy} 
                          className="h-2"
                        />
                      </div>
                      
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm font-medium">Precision</span>
                          <span className="text-sm font-medium">
                            {scanningConfig.performanceMetrics.precision.toFixed(1)}%
                          </span>
                        </div>
                        <Progress 
                          value={scanningConfig.performanceMetrics.precision} 
                          className="h-2"
                        />
                      </div>
                      
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm font-medium">Recall</span>
                          <span className="text-sm font-medium">
                            {scanningConfig.performanceMetrics.recall.toFixed(1)}%
                          </span>
                        </div>
                        <Progress 
                          value={scanningConfig.performanceMetrics.recall} 
                          className="h-2"
                        />
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="text-base font-medium mb-2">Error Rates</h4>
                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm font-medium">False Positives</span>
                          <span className="text-sm font-medium">
                            {scanningConfig.performanceMetrics.falsePositiveRate.toFixed(1)}%
                          </span>
                        </div>
                        <Progress 
                          value={scanningConfig.performanceMetrics.falsePositiveRate} 
                          className="h-2 bg-gray-100"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          Legitimate content incorrectly flagged as problematic
                        </p>
                      </div>
                      
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm font-medium">False Negatives</span>
                          <span className="text-sm font-medium">
                            {scanningConfig.performanceMetrics.falseNegativeRate.toFixed(1)}%
                          </span>
                        </div>
                        <Progress 
                          value={scanningConfig.performanceMetrics.falseNegativeRate} 
                          className="h-2 bg-gray-100"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          Problematic content incorrectly allowed through
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-6">
                  <div className="rounded-lg border p-4">
                    <h4 className="text-base font-medium mb-3">Processing Statistics</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-500">Total Items Scanned</p>
                        <p className="text-2xl font-semibold">
                          {scanningConfig.performanceMetrics.totalItemsScanned.toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Items Auto-Moderated</p>
                        <p className="text-2xl font-semibold">
                          {scanningConfig.performanceMetrics.itemsAutoModerated.toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Avg Processing Time</p>
                        <p className="text-2xl font-semibold">
                          {scanningConfig.performanceMetrics.averageProcessingTime} ms
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Last Trained</p>
                        <p className="text-base font-medium">
                          {formatDate(scanningConfig.lastTrained)}
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="rounded-lg border p-4">
                    <h4 className="text-base font-medium mb-3">Top Content Categories Flagged</h4>
                    <div className="space-y-3">
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm">Profanity</span>
                          <span className="text-sm">38%</span>
                        </div>
                        <Progress value={38} className="h-2" />
                      </div>
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm">Spam/Scam</span>
                          <span className="text-sm">27%</span>
                        </div>
                        <Progress value={27} className="h-2" />
                      </div>
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm">External Links</span>
                          <span className="text-sm">19%</span>
                        </div>
                        <Progress value={19} className="h-2" />
                      </div>
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm">Contact Information</span>
                          <span className="text-sm">11%</span>
                        </div>
                        <Progress value={11} className="h-2" />
                      </div>
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm">Other</span>
                          <span className="text-sm">5%</span>
                        </div>
                        <Progress value={5} className="h-2" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <div className="text-sm text-gray-500">
                Data based on scanning performance over the last 30 days. Updated daily.
              </div>
            </CardFooter>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AutomatedContentScanning; 