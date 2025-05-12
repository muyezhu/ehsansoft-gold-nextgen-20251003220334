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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/use-toast";
import { 
  PlusCircle, 
  Trash2, 
  Edit, 
  Copy, 
  Eye, 
  Search,
  FileText,
  MessageSquare,
  AlertTriangle
} from "lucide-react";

// Types for moderation action templates
interface ModerationAction {
  id: string;
  name: string;
  description: string;
  templateText: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  consequenceDescription: string;
  usageCount: number;
  lastUsed: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

interface ModerationActionTemplatesProps {
  onTemplateCreate?: (template: ModerationAction) => void;
  onTemplateUpdate?: (id: string, template: ModerationAction) => void;
  onTemplateDelete?: (id: string) => void;
}

const ModerationActionTemplates: React.FC<ModerationActionTemplatesProps> = ({
  onTemplateCreate,
  onTemplateUpdate,
  onTemplateDelete,
}) => {
  const [templates, setTemplates] = useState<ModerationAction[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isDialogOpen, setIsDialogOpen] = useState<boolean>(false);
  const [editingTemplate, setEditingTemplate] = useState<ModerationAction | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [previewTemplate, setPreviewTemplate] = useState<ModerationAction | null>(null);
  
  // Form state
  const [name, setName] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [templateText, setTemplateText] = useState<string>("");
  const [severity, setSeverity] = useState<'low' | 'medium' | 'high' | 'critical'>('medium');
  const [consequenceDescription, setConsequenceDescription] = useState<string>("");

  // Load templates (mock data for now)
  useEffect(() => {
    const fetchData = async () => {
      try {
        // This would be an API call in a real implementation
        setTemplates(generateMockTemplates());
        setIsLoading(false);
      } catch (error) {
        console.error("Error fetching templates:", error);
        toast({
          title: "Error",
          description: "Failed to load moderation templates. Please try again.",
          variant: "destructive",
        });
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  // Filter templates based on search term
  const filteredTemplates = templates.filter((template) =>
    template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    template.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    template.templateText.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Open dialog for creating/editing templates
  const openTemplateDialog = (template?: ModerationAction) => {
    if (template) {
      setEditingTemplate(template);
      setName(template.name);
      setDescription(template.description);
      setTemplateText(template.templateText);
      setSeverity(template.severity);
      setConsequenceDescription(template.consequenceDescription);
    } else {
      setEditingTemplate(null);
      setName("");
      setDescription("");
      setTemplateText("");
      setSeverity('medium');
      setConsequenceDescription("");
    }
    
    setIsDialogOpen(true);
  };

  // Handle template form submission
  const handleSubmit = () => {
    if (!name.trim()) {
      toast({
        title: "Error",
        description: "Template name is required.",
        variant: "destructive",
      });
      return;
    }
    
    if (!templateText.trim()) {
      toast({
        title: "Error",
        description: "Template text is required.",
        variant: "destructive",
      });
      return;
    }

    if (editingTemplate) {
      // Update existing template
      const updatedTemplate: ModerationAction = {
        ...editingTemplate,
        name,
        description,
        templateText,
        severity,
        consequenceDescription,
        updatedAt: new Date(),
      };

      setTemplates(prevTemplates => 
        prevTemplates.map(template => 
          template.id === editingTemplate.id ? updatedTemplate : template
        )
      );

      if (onTemplateUpdate) {
        onTemplateUpdate(editingTemplate.id, updatedTemplate);
      }

      toast({
        title: "Template Updated",
        description: `The template "${name}" has been updated successfully.`,
        variant: "default",
      });
    } else {
      // Create new template
      const newTemplate: ModerationAction = {
        id: `template-${Math.random().toString(36).substr(2, 9)}`,
        name,
        description,
        templateText,
        severity,
        consequenceDescription,
        usageCount: 0,
        lastUsed: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      setTemplates(prevTemplates => [...prevTemplates, newTemplate]);

      if (onTemplateCreate) {
        onTemplateCreate(newTemplate);
      }

      toast({
        title: "Template Created",
        description: `The template "${name}" has been created successfully.`,
        variant: "default",
      });
    }

    setIsDialogOpen(false);
    setEditingTemplate(null);
  };

  // Delete a template
  const handleDelete = (id: string) => {
    setTemplates(prevTemplates => prevTemplates.filter(template => template.id !== id));
    
    if (onTemplateDelete) {
      onTemplateDelete(id);
    }
    
    toast({
      title: "Template Deleted",
      description: "The template has been deleted successfully.",
      variant: "default",
    });
  };

  // Copy template to clipboard
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(
      () => {
        toast({
          title: "Copied to Clipboard",
          description: "Template text has been copied to clipboard.",
          variant: "default",
        });
      },
      () => {
        toast({
          title: "Copy Failed",
          description: "Failed to copy template to clipboard.",
          variant: "destructive",
        });
      }
    );
  };

  // Generate mock templates for testing
  const generateMockTemplates = (): ModerationAction[] => {
    return [
      {
        id: "template-1",
        name: "First Warning",
        description: "A friendly first warning for minor violations",
        templateText: "Dear {{userName}},\n\nWe've noticed that your recent {{contentType}} violated our community guidelines regarding {{violationType}}. This is a friendly reminder to review our guidelines.\n\nRegards,\nThe Moderation Team",
        severity: 'low',
        consequenceDescription: "No immediate action taken besides notification",
        usageCount: 423,
        lastUsed: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
        createdAt: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000), // 120 days ago
        updatedAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
      },
      {
        id: "template-2",
        name: "Content Removal",
        description: "Notification for removed content",
        templateText: "Dear {{userName}},\n\nYour recent {{contentType}} has been removed for violating our community guidelines regarding {{violationType}}. Repeated violations may result in account restrictions.\n\nRegards,\nThe Moderation Team",
        severity: 'medium',
        consequenceDescription: "Content is permanently removed",
        usageCount: 215,
        lastUsed: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
        createdAt: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000), // 90 days ago
        updatedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000), // 15 days ago
      },
      {
        id: "template-3",
        name: "Temporary Suspension",
        description: "Notice of temporary account suspension",
        templateText: "Dear {{userName}},\n\nDue to repeated violations of our community guidelines, your account has been temporarily suspended for {{suspensionDuration}}. During this time, you will not be able to post new content.\n\nRegards,\nThe Moderation Team",
        severity: 'high',
        consequenceDescription: "User cannot post for specified duration",
        usageCount: 87,
        lastUsed: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
        createdAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000), // 60 days ago
        updatedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), // 10 days ago
      },
      {
        id: "template-4",
        name: "Account Termination",
        description: "Final notice for account termination",
        templateText: "Dear {{userName}},\n\nDue to severe or repeated violations of our community guidelines, your account has been permanently terminated. This decision has been made after careful review of your account activity.\n\nIf you believe this decision was made in error, you may submit an appeal within 30 days.\n\nRegards,\nThe Trust & Safety Team",
        severity: 'critical',
        consequenceDescription: "Account is permanently terminated",
        usageCount: 32,
        lastUsed: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), // 10 days ago
        createdAt: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000), // 45 days ago
        updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
      },
    ];
  };

  // Helper for getting severity badge
  const getSeverityBadge = (severity: 'low' | 'medium' | 'high' | 'critical') => {
    switch (severity) {
      case 'low':
        return <Badge variant="outline" className="bg-blue-100">Low</Badge>;
      case 'medium':
        return <Badge variant="outline" className="bg-yellow-100">Medium</Badge>;
      case 'high':
        return <Badge variant="outline" className="bg-orange-100">High</Badge>;
      case 'critical':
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
    }).format(date);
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
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="flex items-center">
                <MessageSquare className="mr-2 h-5 w-5" />
                Moderation Action Templates
              </CardTitle>
              <CardDescription>
                Create and manage standardized responses for moderation actions
              </CardDescription>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => openTemplateDialog()}>
                  <PlusCircle className="mr-2 h-4 w-4" />
                  New Template
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                  <DialogTitle>{editingTemplate ? "Edit Template" : "Create New Template"}</DialogTitle>
                  <DialogDescription>
                    {editingTemplate
                      ? "Update this template for moderation responses."
                      : "Create a standardized template for moderation actions."}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Template Name</label>
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="E.g., First Warning, Content Removal"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Description</label>
                    <Input
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Brief description of when to use this template"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Severity</label>
                    <select
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      value={severity}
                      onChange={(e) => setSeverity(e.target.value as any)}
                    >
                      <option value="low">Low - Minor guidelines violation</option>
                      <option value="medium">Medium - Serious violation, content removal</option>
                      <option value="high">High - Temporary restriction</option>
                      <option value="critical">Critical - Permanent action</option>
                    </select>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Consequence Description</label>
                    <Input
                      value={consequenceDescription}
                      onChange={(e) => setConsequenceDescription(e.target.value)}
                      placeholder="E.g., Content is removed, Account is suspended for 3 days"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Template Text</label>
                    <div className="text-xs text-muted-foreground mb-2">
                      Use placeholders like {{userName}}, {{contentType}}, {{violationType}}, etc.
                    </div>
                    <Textarea
                      value={templateText}
                      onChange={(e) => setTemplateText(e.target.value)}
                      placeholder="Enter the template text here..."
                      rows={10}
                      className="font-mono text-sm"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleSubmit}>
                    {editingTemplate ? "Update Template" : "Create Template"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
          
          <div className="mt-4">
            <Input
              placeholder="Search templates..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-md"
              icon={<Search className="h-4 w-4" />}
            />
          </div>
        </CardHeader>
        
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[200px]">Template Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="w-[100px]">Severity</TableHead>
                <TableHead className="w-[150px]">Usage</TableHead>
                <TableHead className="w-[100px]">Last Used</TableHead>
                <TableHead className="w-[150px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTemplates.length > 0 ? (
                filteredTemplates.map((template) => (
                  <TableRow key={template.id}>
                    <TableCell className="font-medium">{template.name}</TableCell>
                    <TableCell>{template.description}</TableCell>
                    <TableCell>{getSeverityBadge(template.severity)}</TableCell>
                    <TableCell>{template.usageCount} times</TableCell>
                    <TableCell>{formatDate(template.lastUsed)}</TableCell>
                    <TableCell>
                      <div className="flex space-x-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setPreviewTemplate(template)}
                          title="Preview template"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => copyToClipboard(template.templateText)}
                          title="Copy template"
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openTemplateDialog(template)}
                          title="Edit template"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(template.id)}
                          title="Delete template"
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-4">
                    No templates found matching the search criteria.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
        
        <CardFooter className="text-sm text-gray-500">
          Template variables: {{userName}}, {{contentType}}, {{violationType}}, {{suspensionDuration}}, etc.
        </CardFooter>
      </Card>

      {/* Template Preview Dialog */}
      {previewTemplate && (
        <Dialog open={!!previewTemplate} onOpenChange={(open) => !open && setPreviewTemplate(null)}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle className="flex items-center">
                <FileText className="mr-2 h-5 w-5" />
                {previewTemplate.name}
              </DialogTitle>
              <DialogDescription>
                {previewTemplate.description}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Severity:</span>
                <span>{getSeverityBadge(previewTemplate.severity)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Consequence:</span>
                <span className="text-sm">{previewTemplate.consequenceDescription}</span>
              </div>
              <div className="border rounded-md p-4 bg-gray-50">
                <pre className="whitespace-pre-wrap text-sm font-mono">
                  {previewTemplate.templateText}
                </pre>
              </div>
              <div className="text-xs text-gray-500">
                <div className="flex items-center text-amber-600 mb-1">
                  <AlertTriangle className="h-3 w-3 mr-1" />
                  Template placeholders will be replaced with actual values when sent.
                </div>
                <div>Last updated: {formatDate(previewTemplate.updatedAt)}</div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => copyToClipboard(previewTemplate.templateText)}>
                <Copy className="mr-2 h-4 w-4" />
                Copy Text
              </Button>
              <Button onClick={() => setPreviewTemplate(null)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default ModerationActionTemplates; 