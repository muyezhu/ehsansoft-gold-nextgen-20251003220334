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
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { 
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PlusCircle, Trash2, Filter, FileCode, RefreshCw, Edit, Save, XCircle } from 'lucide-react';

// Types for content filtering rules
interface FilterRule {
  id: string;
  name: string;
  description: string;
  contentTypes: string[];
  pattern: string;
  patternType: 'keyword' | 'regex' | 'ai';
  action: 'flag' | 'block' | 'notify';
  severity: 'low' | 'medium' | 'high';
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  matchCount?: number;
}

interface ContentFilteringRulesProps {
  className?: string;
}

export function ContentFilteringRules({ className }: ContentFilteringRulesProps) {
  const [rules, setRules] = useState<FilterRule[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [editingRule, setEditingRule] = useState<FilterRule | null>(null);
  const [isAddingRule, setIsAddingRule] = useState<boolean>(false);
  
  // Fetch rules on component mount
  useEffect(() => {
    fetchRules();
  }, []);
  
  // Fetch filtering rules
  const fetchRules = async () => {
    setLoading(true);
    try {
      // In a real implementation, this would be an API call
      // Mock data for demonstration
      await new Promise(resolve => setTimeout(resolve, 800));
      
      const mockRules = generateMockRules(12);
      setRules(mockRules);
    } catch (error) {
      console.error('Error fetching filter rules:', error);
    } finally {
      setLoading(false);
    }
  };
  
  // Generate mock filtering rules
  const generateMockRules = (count: number): FilterRule[] => {
    const patternTypes: ('keyword' | 'regex' | 'ai')[] = ['keyword', 'regex', 'ai'];
    const actions: ('flag' | 'block' | 'notify')[] = ['flag', 'block', 'notify'];
    const severities: ('low' | 'medium' | 'high')[] = ['low', 'medium', 'high'];
    
    const rules: FilterRule[] = [];
    
    // Predefined set of common rules
    const commonRules = [
      {
        name: 'Profanity Filter',
        description: 'Blocks content containing profanity and explicit language',
        pattern: '(profanity|explicit|offensive)\\s+language',
        patternType: 'regex' as const,
        contentTypes: ['comment', 'review', 'post'],
        action: 'block' as const,
        severity: 'high' as const,
      },
      {
        name: 'Personal Information Detection',
        description: 'Flags content that might contain personal information like phone numbers or email addresses',
        pattern: '(phone|email|address|SSN|passport)',
        patternType: 'keyword' as const,
        contentTypes: ['comment', 'post', 'profile'],
        action: 'flag' as const,
        severity: 'high' as const,
      },
      {
        name: 'Spam Keywords',
        description: 'Identifies potential spam content',
        pattern: '(buy now|click here|special offer|limited time|discount|free)',
        patternType: 'regex' as const,
        contentTypes: ['comment', 'review', 'post'],
        action: 'flag' as const,
        severity: 'medium' as const,
      },
      {
        name: 'URL Detection',
        description: 'Flags content with external URLs that might be suspicious',
        pattern: 'https?:\\/\\/(?!melligold\\.com)',
        patternType: 'regex' as const,
        contentTypes: ['comment', 'review', 'post'],
        action: 'flag' as const,
        severity: 'medium' as const,
      },
      {
        name: 'AI-based Harassment Detection',
        description: 'Uses AI to identify harassing or bullying content',
        pattern: 'ai-model-harassment-detection',
        patternType: 'ai' as const,
        contentTypes: ['comment', 'review', 'post'],
        action: 'block' as const,
        severity: 'high' as const,
      },
      {
        name: 'Scam Detection',
        description: 'Identifies potential scams and fraud attempts',
        pattern: '(scam|fraud|fake|urgent|money|wire transfer|bank details)',
        patternType: 'keyword' as const,
        contentTypes: ['comment', 'post'],
        action: 'block' as const,
        severity: 'high' as const,
      },
    ];
    
    for (let i = 0; i < count; i++) {
      const baseRule = i < commonRules.length 
        ? commonRules[i]
        : {
            name: `Rule #${i + 1}`,
            description: `Description for rule #${i + 1}`,
            pattern: `pattern-${i + 1}`,
            patternType: patternTypes[Math.floor(Math.random() * patternTypes.length)],
            contentTypes: ['comment', 'post', 'review', 'profile', 'image'].slice(0, 1 + Math.floor(Math.random() * 4)),
            action: actions[Math.floor(Math.random() * actions.length)],
            severity: severities[Math.floor(Math.random() * severities.length)],
          };
      
      const createdAt = new Date();
      createdAt.setDate(createdAt.getDate() - Math.floor(Math.random() * 60));
      
      const updatedAt = new Date(createdAt);
      updatedAt.setDate(updatedAt.getDate() + Math.floor(Math.random() * 30));
      
      rules.push({
        id: `RULE-${1000 + i}`,
        ...baseRule,
        isActive: Math.random() > 0.2,
        createdAt,
        updatedAt,
        createdBy: `Admin ${100 + Math.floor(Math.random() * 10)}`,
        matchCount: Math.floor(Math.random() * 1000),
      });
    }
    
    return rules;
  };
  
  // Toggle rule active state
  const toggleRuleActive = (ruleId: string) => {
    setRules(prevRules => 
      prevRules.map(rule => 
        rule.id === ruleId 
          ? { ...rule, isActive: !rule.isActive, updatedAt: new Date() }
          : rule
      )
    );
  };
  
  // Delete a rule
  const deleteRule = (ruleId: string) => {
    if (confirm('Are you sure you want to delete this rule?')) {
      setRules(prevRules => prevRules.filter(rule => rule.id !== ruleId));
    }
  };
  
  // Start editing a rule
  const startEditing = (rule: FilterRule) => {
    setEditingRule({ ...rule });
    setIsAddingRule(false);
  };
  
  // Start adding a new rule
  const startAddingRule = () => {
    const newRule: FilterRule = {
      id: `RULE-NEW-${Date.now()}`,
      name: '',
      description: '',
      contentTypes: [],
      pattern: '',
      patternType: 'keyword',
      action: 'flag',
      severity: 'medium',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: 'Current Admin',
    };
    
    setEditingRule(newRule);
    setIsAddingRule(true);
  };
  
  // Save edited or new rule
  const saveRule = () => {
    if (!editingRule) return;
    
    if (isAddingRule) {
      setRules(prevRules => [...prevRules, editingRule]);
    } else {
      setRules(prevRules => 
        prevRules.map(rule => 
          rule.id === editingRule.id ? { ...editingRule, updatedAt: new Date() } : rule
        )
      );
    }
    
    setEditingRule(null);
    setIsAddingRule(false);
  };
  
  // Get badge variant for severity
  const getSeverityBadgeVariant = (severity: string) => {
    switch(severity) {
      case 'high': return 'destructive';
      case 'medium': return 'outline';
      case 'low': return 'secondary';
      default: return 'outline';
    }
  };
  
  // Get badge variant for action
  const getActionBadgeVariant = (action: string) => {
    switch(action) {
      case 'block': return 'destructive';
      case 'flag': return 'warning';
      case 'notify': return 'outline';
      default: return 'outline';
    }
  };
  
  // Format content types for display
  const formatContentTypes = (types: string[]) => {
    return types.map(type => 
      <Badge key={type} variant="secondary" className="mr-1 capitalize">
        {type}
      </Badge>
    );
  };

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center">
            <Filter className="mr-2 h-6 w-6" />
            Content Filtering Rules
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={startAddingRule}
            className="flex items-center"
          >
            <PlusCircle className="h-4 w-4 mr-1" />
            Add Rule
          </Button>
        </CardTitle>
        <CardDescription>
          Configure rules to automatically flag, block or notify about potentially problematic content
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-10">Loading content filtering rules...</div>
        ) : rules.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[200px]">Rule</TableHead>
                <TableHead>Pattern</TableHead>
                <TableHead>Content Types</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rules.map(rule => (
                <TableRow key={rule.id}>
                  <TableCell>
                    <div className="font-medium">{rule.name}</div>
                    <div className="text-xs text-muted-foreground">{rule.description}</div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center">
                      <Badge variant="outline" className="mr-2">
                        {rule.patternType === 'ai' ? 'AI Model' : rule.patternType}
                      </Badge>
                      <span className="text-sm font-mono truncate max-w-[200px]">
                        {rule.patternType === 'ai' ? '[AI detection model]' : rule.pattern}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {formatContentTypes(rule.contentTypes)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={getSeverityBadgeVariant(rule.severity)}>
                      {rule.severity.toUpperCase()}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={getActionBadgeVariant(rule.action)}>
                      {rule.action.toUpperCase()}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center">
                      <Switch 
                        checked={rule.isActive} 
                        onCheckedChange={() => toggleRuleActive(rule.id)}
                        className="mr-2"
                      />
                      <span>{rule.isActive ? 'Active' : 'Inactive'}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => startEditing(rule)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="destructive" 
                        size="sm" 
                        onClick={() => deleteRule(rule.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <div className="flex justify-center py-10 text-muted-foreground">
            No filtering rules defined
          </div>
        )}
        
        {editingRule && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-3xl max-h-[90vh] overflow-auto">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center">
                    <FileCode className="mr-2 h-6 w-6" />
                    {isAddingRule ? 'Create New Rule' : 'Edit Rule'}
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => {
                    setEditingRule(null);
                    setIsAddingRule(false);
                  }}>
                    ✕
                  </Button>
                </CardTitle>
                <CardDescription>
                  {isAddingRule 
                    ? 'Configure settings for the new content filtering rule' 
                    : 'Modify the settings for this content filtering rule'}
                </CardDescription>
              </CardHeader>
              
              <CardContent className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Rule Name</label>
                  <Input 
                    value={editingRule.name} 
                    onChange={(e) => setEditingRule({...editingRule, name: e.target.value})}
                    placeholder="Enter rule name"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">Description</label>
                  <Input 
                    value={editingRule.description} 
                    onChange={(e) => setEditingRule({...editingRule, description: e.target.value})}
                    placeholder="Enter rule description"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">Content Types</label>
                  <div className="flex flex-wrap gap-2">
                    {['comment', 'review', 'post', 'profile', 'image'].map(type => (
                      <Badge 
                        key={type}
                        variant={editingRule.contentTypes.includes(type) ? 'default' : 'outline'}
                        className="cursor-pointer capitalize"
                        onClick={() => {
                          if (editingRule.contentTypes.includes(type)) {
                            setEditingRule({
                              ...editingRule, 
                              contentTypes: editingRule.contentTypes.filter(t => t !== type)
                            });
                          } else {
                            setEditingRule({
                              ...editingRule, 
                              contentTypes: [...editingRule.contentTypes, type]
                            });
                          }
                        }}
                      >
                        {type}
                      </Badge>
                    ))}
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">Pattern Type</label>
                  <Select 
                    value={editingRule.patternType}
                    onValueChange={(value) => setEditingRule({
                      ...editingRule, 
                      patternType: value as 'keyword' | 'regex' | 'ai'
                    })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select pattern type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="keyword">Keyword</SelectItem>
                      <SelectItem value="regex">Regular Expression</SelectItem>
                      <SelectItem value="ai">AI Model</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">Pattern</label>
                  {editingRule.patternType === 'ai' ? (
                    <Select 
                      value={editingRule.pattern}
                      onValueChange={(value) => setEditingRule({...editingRule, pattern: value})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select AI model" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ai-model-harassment-detection">Harassment Detection</SelectItem>
                        <SelectItem value="ai-model-offensive-content">Offensive Content</SelectItem>
                        <SelectItem value="ai-model-spam-detection">Spam Detection</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input 
                      value={editingRule.pattern} 
                      onChange={(e) => setEditingRule({...editingRule, pattern: e.target.value})}
                      placeholder={editingRule.patternType === 'keyword' 
                        ? "Enter keywords separated by commas or pipes (|)" 
                        : "Enter regular expression pattern"}
                      className="font-mono"
                    />
                  )}
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">Action</label>
                  <Select 
                    value={editingRule.action}
                    onValueChange={(value) => setEditingRule({
                      ...editingRule, 
                      action: value as 'flag' | 'block' | 'notify'
                    })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select action" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="flag">Flag for Review</SelectItem>
                      <SelectItem value="block">Block Content</SelectItem>
                      <SelectItem value="notify">Notify Moderators</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">Severity</label>
                  <Select 
                    value={editingRule.severity}
                    onValueChange={(value) => setEditingRule({
                      ...editingRule, 
                      severity: value as 'low' | 'medium' | 'high'
                    })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select severity" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Switch 
                    id="rule-active"
                    checked={editingRule.isActive} 
                    onCheckedChange={(checked) => setEditingRule({...editingRule, isActive: checked})}
                  />
                  <label htmlFor="rule-active" className="text-sm font-medium">
                    Rule Active
                  </label>
                </div>
              </CardContent>
              
              <CardFooter className="flex justify-between pt-4">
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setEditingRule(null);
                    setIsAddingRule(false);
                  }}
                >
                  <XCircle className="h-4 w-4 mr-2" /> Cancel
                </Button>
                <Button 
                  variant="default" 
                  onClick={saveRule}
                  disabled={!editingRule.name || !editingRule.pattern || editingRule.contentTypes.length === 0}
                >
                  <Save className="h-4 w-4 mr-2" /> Save Rule
                </Button>
              </CardFooter>
            </Card>
          </div>
        )}
      </CardContent>
      
      <CardFooter className="border-t pt-6 flex justify-between flex-wrap gap-2">
        <div className="text-sm text-muted-foreground">
          {rules.filter(rule => rule.isActive).length} active rules of {rules.length} total rules
        </div>
        
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={fetchRules}
            className="flex items-center"
          >
            <RefreshCw className="h-4 w-4 mr-1" />
            Refresh
          </Button>
          <Button 
            variant="default" 
            size="sm"
            onClick={startAddingRule}
            className="flex items-center"
          >
            <PlusCircle className="h-4 w-4 mr-1" />
            Add Rule
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}

export default ContentFilteringRules; 