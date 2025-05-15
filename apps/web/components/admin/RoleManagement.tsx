'use client';

import { useState, useEffect } from 'react';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { 
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  Users, 
  Shield, 
  PlusCircle, 
  Edit, 
  Trash2, 
  Search, 
  Save,
  X,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

// Types for the role management
interface Permission {
  id: number;
  name: string;
  description: string;
  resource_type: string;
  permission_type: string;
}

interface Role {
  id: number;
  name: string;
  description: string;
  is_system_role: boolean;
  permissions: Permission[];
}

// Form schema for role creation/editing
const roleFormSchema = z.object({
  name: z.string().min(2, {
    message: "Role name must be at least 2 characters.",
  }),
  description: z.string().min(5, {
    message: "Description must be at least 5 characters.",
  }),
  permissions: z.array(z.string())
});

type RoleFormValues = z.infer<typeof roleFormSchema>;

// API functions for role management
const fetchRoles = async (): Promise<Role[]> => {
  const response = await fetch('/api/admin/roles');
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to fetch roles');
  }
  return await response.json();
};

const fetchPermissions = async (): Promise<Permission[]> => {
  const response = await fetch('/api/admin/permissions');
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to fetch permissions');
  }
  return await response.json();
};

const createRole = async (roleData: RoleFormValues): Promise<Role> => {
  const response = await fetch('/api/admin/roles', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(roleData),
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to create role');
  }
  
  return await response.json();
};

const updateRole = async (roleId: number, roleData: RoleFormValues): Promise<Role> => {
  const response = await fetch(`/api/admin/roles/${roleId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(roleData),
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to update role');
  }
  
  return await response.json();
};

const deleteRole = async (roleId: number): Promise<boolean> => {
  const response = await fetch(`/api/admin/roles/${roleId}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
    },
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to delete role');
  }
  
  return true;
};

export function RoleManagement() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState<boolean>(false);
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [currentRoleId, setCurrentRoleId] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [submitLoading, setSubmitLoading] = useState<boolean>(false);
  
  const { toast } = useToast();
  
  const form = useForm<RoleFormValues>({
    resolver: zodResolver(roleFormSchema),
    defaultValues: {
      name: '',
      description: '',
      permissions: []
    }
  });
  
  // Fetch roles and permissions on component mount
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const [rolesData, permissionsData] = await Promise.all([
          fetchRoles(),
          fetchPermissions()
        ]);
        
        setRoles(rolesData);
        setPermissions(permissionsData);
      } catch (err) {
        console.error(err);
        setError(err instanceof Error ? err.message : 'Failed to load roles and permissions');
      } finally {
        setLoading(false);
      }
    };
    
    loadData();
  }, []);
  
  // Filter roles based on search term
  const filteredRoles = roles.filter(role => 
    role.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    role.description.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  // Group permissions by resource type for better organization
  const groupedPermissions = permissions.reduce((groups, permission) => {
    const resourceType = permission.resource_type;
    if (!groups[resourceType]) {
      groups[resourceType] = [];
    }
    groups[resourceType].push(permission);
    return groups;
  }, {} as Record<string, Permission[]>);
  
  const handleCreateRole = () => {
    setIsEditMode(false);
    setCurrentRoleId(null);
    
    // Reset form values
    form.reset({
      name: '',
      description: '',
      permissions: []
    });
    
    setIsDialogOpen(true);
  };
  
  const handleEditRole = (role: Role) => {
    setIsEditMode(true);
    setCurrentRoleId(role.id);
    
    // Set form values to current role
    form.reset({
      name: role.name,
      description: role.description,
      permissions: role.permissions.map(p => p.name)
    });
    
    setIsDialogOpen(true);
  };
  
  const handleDeleteRole = async (roleId: number) => {
    if (confirm('Are you sure you want to delete this role? This action cannot be undone.')) {
      try {
        const success = await deleteRole(roleId);
        
        if (success) {
          // Update local state
          setRoles(roles.filter(role => role.id !== roleId));
          
          toast({
            title: "Role deleted",
            description: "The role has been successfully deleted.",
          });
        }
      } catch (err) {
        toast({
          title: "Error",
          description: err instanceof Error ? err.message : "Failed to delete role. Please try again.",
          variant: "destructive",
        });
        console.error(err);
      }
    }
  };
  
  const onSubmit = async (values: RoleFormValues) => {
    try {
      setSubmitLoading(true);
      
      if (isEditMode && currentRoleId) {
        // Update existing role
        const updatedRole = await updateRole(currentRoleId, values);
        
        // Update local state
        setRoles(roles.map(role => 
          role.id === currentRoleId ? updatedRole : role
        ));
        
        toast({
          title: "Role updated",
          description: "The role has been successfully updated.",
        });
      } else {
        // Create new role
        const newRole = await createRole(values);
        
        // Update local state
        setRoles([...roles, newRole]);
        
        toast({
          title: "Role created",
          description: "The new role has been successfully created.",
        });
      }
      
      // Close the dialog
      setIsDialogOpen(false);
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error 
          ? err.message 
          : (isEditMode ? "Failed to update role." : "Failed to create role."),
        variant: "destructive",
      });
      console.error(err);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    
    Promise.all([
      fetchRoles(),
      fetchPermissions()
    ])
    .then(([rolesData, permissionsData]) => {
      setRoles(rolesData);
      setPermissions(permissionsData);
      setLoading(false);
    })
    .catch(err => {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to load roles and permissions');
      setLoading(false);
    });
  };
  
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Role Management</h2>
          <p className="text-muted-foreground">
            Manage roles and their permissions
          </p>
        </div>
        
        <Button onClick={handleCreateRole} disabled={loading || !!error}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Create Role
        </Button>
      </div>
      
      {!loading && !error && (
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search roles..."
            className="pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      )}
      
      {loading ? (
        <div className="flex flex-col justify-center items-center h-64 space-y-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p>Loading roles and permissions...</p>
        </div>
      ) : error ? (
        <Alert variant="destructive" className="my-4">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription className="flex flex-col space-y-2">
            <p>{error}</p>
            <Button onClick={handleRetry} variant="outline" size="sm" className="w-24 mt-2">
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Role Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Permissions</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRoles.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center">
                    No roles found
                  </TableCell>
                </TableRow>
              ) : (
                filteredRoles.map((role) => (
                  <TableRow key={role.id}>
                    <TableCell className="font-medium">{role.name}</TableCell>
                    <TableCell>{role.description}</TableCell>
                    <TableCell>
                      {role.is_system_role ? (
                        <Badge variant="secondary">System</Badge>
                      ) : (
                        <Badge>Custom</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1 max-w-md">
                        {role.permissions.length === 0 ? (
                          <span className="text-muted-foreground text-sm italic">No permissions</span>
                        ) : (
                          <>
                            {role.permissions.slice(0, 3).map((permission) => (
                              <Badge key={permission.id} variant="outline">
                                {permission.name}
                              </Badge>
                            ))}
                            {role.permissions.length > 3 && (
                              <Badge variant="outline">
                                +{role.permissions.length - 3} more
                              </Badge>
                            )}
                          </>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button 
                          variant="ghost" 
                          size="icon"
                          onClick={() => handleEditRole(role)}
                          disabled={role.is_system_role}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon"
                          onClick={() => handleDeleteRole(role.id)}
                          disabled={role.is_system_role}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Card>
      )}
      
      {/* Dialog for creating/editing roles */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {isEditMode ? 'Edit Role' : 'Create New Role'}
            </DialogTitle>
            <DialogDescription>
              {isEditMode 
                ? 'Update the role details and permissions.' 
                : 'Define a new role with specific permissions.'}
            </DialogDescription>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Role Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter role name" {...field} />
                    </FormControl>
                    <FormDescription>
                      A unique identifier for this role.
                    </FormDescription>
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
                      <Textarea 
                        placeholder="Enter a description for this role"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      A brief description of what this role is for.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="permissions"
                render={() => (
                  <FormItem>
                    <FormLabel>Permissions</FormLabel>
                    <FormDescription>
                      Select the permissions for this role.
                    </FormDescription>
                    
                    <ScrollArea className="h-72 rounded-md border p-4">
                      {Object.keys(groupedPermissions).length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-center p-4">
                          <AlertCircle className="h-8 w-8 text-muted-foreground mb-2" />
                          <p className="text-muted-foreground">No permissions available</p>
                          <p className="text-sm text-muted-foreground mt-1">
                            There are no permissions defined in the system or there was an error loading them.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-6">
                          {Object.entries(groupedPermissions).map(([resourceType, permissions]) => (
                            <div key={resourceType} className="space-y-2">
                              <h4 className="font-medium capitalize">{resourceType}</h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                {permissions.map((permission) => (
                                  <FormField
                                    key={permission.id}
                                    control={form.control}
                                    name="permissions"
                                    render={({ field }) => {
                                      return (
                                        <FormItem
                                          key={permission.id}
                                          className="flex flex-row items-start space-x-3 space-y-0"
                                        >
                                          <FormControl>
                                            <Checkbox
                                              checked={field.value?.includes(permission.name)}
                                              onCheckedChange={(checked) => {
                                                const newValue = checked
                                                  ? [...field.value, permission.name]
                                                  : field.value?.filter(
                                                      (value) => value !== permission.name
                                                    );
                                                field.onChange(newValue);
                                              }}
                                            />
                                          </FormControl>
                                          <div className="space-y-1 leading-none">
                                            <FormLabel className="font-normal">
                                              {permission.name}
                                            </FormLabel>
                                            <p className="text-xs text-muted-foreground">
                                              {permission.description}
                                            </p>
                                          </div>
                                        </FormItem>
                                      );
                                    }}
                                  />
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </ScrollArea>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsDialogOpen(false)}
                  disabled={submitLoading}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={submitLoading}>
                  {submitLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {isEditMode ? 'Update Role' : 'Create Role'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
} 