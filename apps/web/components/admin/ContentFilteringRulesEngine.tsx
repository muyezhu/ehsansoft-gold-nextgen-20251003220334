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
  TableCaption,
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
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "@/components/ui/use-toast";
import { 
  PlusCircle, 
  Trash2, 
  Edit, 
  CheckCircle, 
  XCircle, 
  ChevronDown, 
  ChevronUp,
  Filter,
  Eye,
  Search
} from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { 
  ContentType, 
  PriorityLevel, 
  ModerationStatus, 
  ModerationReason 
} from "./ContentModerationDashboard";

// Types for the rules engine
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
  createdAt: Date;
  updatedAt: Date;
}

// Form validation schema
const ruleFormSchema = z.object({
  name: z.string().min(3, {
    message: "Rule name must be at least 3 characters.",
  }),
  description: z.string().optional(),
  keywords: z.string(),
  patterns: z.string().optional(),
  contentTypes: z.array(z.nativeEnum(ContentType)).min(1, {
    message: "Select at least one content type.",
  }),
  priority: z.nativeEnum(PriorityLevel),
  action: z.string(),
  isActive: z.boolean().default(true),
});

type RuleFormValues = z.infer<typeof ruleFormSchema>;

interface ContentFilteringRulesEngineProps {
  onRuleCreate?: (rule: ModerationRule) => void;
  onRuleUpdate?: (id: string, rule: ModerationRule) => void;
  onRuleDelete?: (id: string) => void;
  onRuleToggle?: (id: string, isActive: boolean) => void;
}

const ContentFilteringRulesEngine: React.FC<ContentFilteringRulesEngineProps> = ({
  onRuleCreate,
  onRuleUpdate,
  onRuleDelete,
  onRuleToggle,
}) => {
  const [rules, setRules] = useState<ModerationRule[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [editingRule, setEditingRule] = useState<ModerationRule | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>("");

  // Initialize the form
  const form = useForm<RuleFormValues>({
    resolver: zodResolver(ruleFormSchema),
    defaultValues: {
      name: "",
      description: "",
      keywords: "",
      patterns: "",
      contentTypes: [ContentType.COMMENT],
      priority: PriorityLevel.MEDIUM,
      action: "Flag for review",
      isActive: true,
    },
  });

  // Load the rules (mock data for now)
  useEffect(() => {
    const fetchRules = async () => {
      try {
        // This would be an API call in a real implementation
        setRules(generateMockRules());
        setIsLoading(false);
      } catch (error) {
        console.error("Error fetching rules:", error);
        toast({
          title: "Error",
          description: "Failed to load moderation rules. Please try again.",
          variant: "destructive",
        });
        setIsLoading(false);
      }
    };

    fetchRules();
  }, []);

  // Filter rules based on search term
  const filteredRules = rules.filter((rule) =>
    rule.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    rule.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Set form values when editing a rule
  useEffect(() => {
    if (editingRule) {
      form.reset({
        name: editingRule.name,
        description: editingRule.description,
        keywords: editingRule.keywords.join(", "),
        patterns: editingRule.patterns.join(", "),
        contentTypes: editingRule.contentTypes,
        priority: editingRule.priority,
        action: editingRule.action,
        isActive: editingRule.isActive,
      });
    } else {
      form.reset({
        name: "",
        description: "",
        keywords: "",
        patterns: "",
        contentTypes: [ContentType.COMMENT],
        priority: PriorityLevel.MEDIUM,
        action: "Flag for review",
        isActive: true,
      });
    }
  }, [editingRule, form]);

  // Handle form submission
  const onSubmit = (values: RuleFormValues) => {
    const keywordsArray = values.keywords
      ? values.keywords.split(",").map((keyword) => keyword.trim()).filter(Boolean)
      : [];
    
    const patternsArray = values.patterns
      ? values.patterns.split(",").map((pattern) => pattern.trim()).filter(Boolean)
      : [];

    if (editingRule) {
      // Update existing rule
      const updatedRule: ModerationRule = {
        ...editingRule,
        name: values.name,
        description: values.description || "",
        keywords: keywordsArray,
        patterns: patternsArray,
        contentTypes: values.contentTypes,
        priority: values.priority,
        action: values.action,
        isActive: values.isActive,
        updatedAt: new Date(),
      };

      setRules((prevRules) =>
        prevRules.map((rule) =>
          rule.id === editingRule.id ? updatedRule : rule
        )
      );

      if (onRuleUpdate) {
        onRuleUpdate(editingRule.id, updatedRule);
      }

      toast({
        title: "Rule Updated",
        description: `The rule "${values.name}" has been updated successfully.`,
        variant: "default",
      });
    } else {
      // Create new rule
      const newRule: ModerationRule = {
        id: `rule-${Math.random().toString(36).substr(2, 9)}`,
        name: values.name,
        description: values.description || "",
        keywords: keywordsArray,
        patterns: patternsArray,
        contentTypes: values.contentTypes,
        priority: values.priority,
        action: values.action,
        isActive: values.isActive,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      setRules((prevRules) => [...prevRules, newRule]);

      if (onRuleCreate) {
        onRuleCreate(newRule);
      }

      toast({
        title: "Rule Created",
        description: `The rule "${values.name}" has been created successfully.`,
        variant: "default",
      });
    }

    setIsDialogOpen(false);
    setEditingRule(null);
  };

  // Handle rule toggle
  const handleRuleToggle = (id: string, isActive: boolean) => {
    setRules((prevRules) =>
      prevRules.map((rule) =>
        rule.id === id ? { ...rule, isActive, updatedAt: new Date() } : rule
      )
    );

    if (onRuleToggle) {
      onRuleToggle(id, isActive);
    }

    toast({
      title: isActive ? "Rule Activated" : "Rule Deactivated",
      description: `The rule has been ${isActive ? "activated" : "deactivated"} successfully.`,
      variant: "default",
    });
  };

  // Handle rule deletion
  const handleRuleDelete = (id: string) => {
    setRules((prevRules) => prevRules.filter((rule) => rule.id !== id));

    if (onRuleDelete) {
      onRuleDelete(id);
    }

    toast({
      title: "Rule Deleted",
      description: "The rule has been deleted successfully.",
      variant: "default",
    });
  };

  // Open the dialog for creating/editing
  const openRuleDialog = (rule?: ModerationRule) => {
    setEditingRule(rule || null);
    setIsDialogOpen(true);
  };

  // Generate mock rules for testing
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
        isActive: true,
        createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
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
        isActive: true,
        createdAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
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
        isActive: true,
        createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      },
      {
        id: "rule-4",
        name: "External Link Detection",
        description: "Flags content with external links for review",
        keywords: [],
        patterns: ["https?:\\/\\/(?!melligold\\.com)[\\w\\.-]+\\.[a-z]{2,}"],
        contentTypes: [ContentType.COMMENT, ContentType.POST, ContentType.PROFILE],
        priority: PriorityLevel.LOW,
        action: "Flag for review",
        isActive: false,
        createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      },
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

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(date);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Content Filtering Rules</CardTitle>
              <CardDescription>
                Create and manage automated content filtering rules
              </CardDescription>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => openRuleDialog()}>
                  <PlusCircle className="mr-2 h-4 w-4" />
                  New Rule
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                  <DialogTitle>{editingRule ? "Edit Rule" : "Create New Rule"}</DialogTitle>
                  <DialogDescription>
                    {editingRule
                      ? "Update the settings for this content filtering rule."
                      : "Configure a new rule to automatically flag or moderate content."}
                  </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Rule Name</FormLabel>
                          <FormControl>
                            <Input placeholder="E.g., Spam Detection" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Description</FormLabel>
                          <FormControl>
                            <Input placeholder="Brief description of the rule's purpose" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="keywords"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Keywords</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter keywords separated by commas"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            Add keywords that should trigger this rule (comma-separated).
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="patterns"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Regex Patterns</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter regex patterns separated by commas"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            Add regex patterns to match specific content formats (optional).
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="contentTypes"
                      render={() => (
                        <FormItem>
                          <FormLabel>Content Types</FormLabel>
                          <div className="grid grid-cols-2 gap-2">
                            {Object.values(ContentType).map((type) => (
                              <FormField
                                key={type}
                                control={form.control}
                                name="contentTypes"
                                render={({ field }) => {
                                  return (
                                    <FormItem
                                      key={type}
                                      className="flex flex-row items-start space-x-3 space-y-0"
                                    >
                                      <FormControl>
                                        <Checkbox
                                          checked={field.value?.includes(type)}
                                          onCheckedChange={(checked) => {
                                            return checked
                                              ? field.onChange([...field.value, type])
                                              : field.onChange(
                                                  field.value?.filter(
                                                    (value) => value !== type
                                                  )
                                                );
                                          }}
                                        />
                                      </FormControl>
                                      <FormLabel className="font-normal">
                                        {type.charAt(0).toUpperCase() + type.slice(1)}
                                      </FormLabel>
                                    </FormItem>
                                  );
                                }}
                              />
                            ))}
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="priority"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Priority</FormLabel>
                            <select
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                              value={field.value}
                              onChange={field.onChange}
                            >
                              <option value={PriorityLevel.LOW}>Low</option>
                              <option value={PriorityLevel.MEDIUM}>Medium</option>
                              <option value={PriorityLevel.HIGH}>High</option>
                              <option value={PriorityLevel.CRITICAL}>Critical</option>
                            </select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="action"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Action</FormLabel>
                            <select
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                              value={field.value}
                              onChange={field.onChange}
                            >
                              <option value="Flag for review">Flag for review</option>
                              <option value="Auto-reject">Auto-reject</option>
                              <option value="Require approval">Require approval</option>
                              <option value="Hide until reviewed">Hide until reviewed</option>
                            </select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <FormField
                      control={form.control}
                      name="isActive"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">Active Status</FormLabel>
                            <FormDescription>
                              Activate or deactivate this rule
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    
                    <DialogFooter>
                      <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button type="submit">
                        {editingRule ? "Update Rule" : "Create Rule"}
                      </Button>
                    </DialogFooter>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
          
          <div className="mt-4">
            <Input
              placeholder="Search rules..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-sm"
              icon={<Search className="h-4 w-4" />}
            />
          </div>
        </CardHeader>
        
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center items-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[250px]">Rule Name</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="w-[120px]">Priority</TableHead>
                  <TableHead className="w-[150px]">Content Types</TableHead>
                  <TableHead className="w-[120px]">Action</TableHead>
                  <TableHead className="w-[100px]">Status</TableHead>
                  <TableHead className="w-[120px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRules.length > 0 ? (
                  filteredRules.map((rule) => (
                    <TableRow key={rule.id}>
                      <TableCell className="font-medium">{rule.name}</TableCell>
                      <TableCell>{rule.description}</TableCell>
                      <TableCell>{getPriorityBadge(rule.priority)}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {rule.contentTypes.map((type) => (
                            <Badge key={type} variant="secondary" className="text-xs">
                              {type.charAt(0).toUpperCase() + type.slice(1)}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>{rule.action}</TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Switch
                            checked={rule.isActive}
                            onCheckedChange={(checked) => handleRuleToggle(rule.id, checked)}
                          />
                          <span className={rule.isActive ? "text-green-600" : "text-gray-500"}>
                            {rule.isActive ? "Active" : "Inactive"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex space-x-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openRuleDialog(rule)}
                            title="Edit rule"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRuleDelete(rule.id)}
                            title="Delete rule"
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-4">
                      No rules found matching the search criteria.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
        
        <CardFooter className="flex justify-between">
          <div className="text-sm text-gray-500">
            {filteredRules.length} {filteredRules.length === 1 ? "rule" : "rules"} found
          </div>
          
          <div className="text-sm text-gray-500">
            Last updated: {rules.length > 0 ? formatDate(new Date(Math.max(...rules.map(r => r.updatedAt.getTime())))) : "Never"}
          </div>
        </CardFooter>
      </Card>
    </div>
  );
};

export default ContentFilteringRulesEngine; 