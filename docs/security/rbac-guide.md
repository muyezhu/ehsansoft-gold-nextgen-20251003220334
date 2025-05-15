# Role-Based Access Control (RBAC) Guide

This guide explains how to use and manage the role-based access control system in MelliGold NextGen.

## Overview

The RBAC system provides fine-grained control over who can access what parts of the application. It consists of:

- **Permissions**: Individual capabilities that can be granted (e.g., `view_users`, `edit_content`)
- **Roles**: Collections of permissions (e.g., "Admin", "Content Editor", "Support")
- **User Role Assignments**: Associations between users and roles

## Permission Structure

Permissions are defined as string constants (via an Enum) and are organized by:

1. **Resource type**: What the permission acts on (users, orders, content, etc.)
2. **Action type**: What action is allowed (view, create, edit, delete)

For example:
- `view_users`: Ability to see user information
- `edit_content`: Ability to modify content
- `approve_kyc`: Ability to verify KYC documents

## Built-in Roles

The system comes with predefined roles:

| Role | Description | Key Permissions |
|------|-------------|----------------|
| Admin | Full platform access | All permissions |
| Manager | Customer and order management | view_users, edit_orders, approve_kyc |
| Customer | Basic user access | view_orders, create_order, view_wallet |

## Managing Roles

### View Roles

Admins can view all roles through the Admin Dashboard:

1. Navigate to Admin → Roles
2. The page displays all roles with their descriptions and permissions

### Create a Role

To create a custom role:

1. Click the "Create Role" button
2. Enter a name and description
3. Select permissions from the list
4. Click "Save"

### Edit a Role

1. Find the role in the list
2. Click the edit icon
3. Modify name, description, or permissions
4. Click "Save"

Note: System roles (built-in) cannot be renamed or deleted, but their permissions can be modified.

### Delete a Role

1. Find the role in the list
2. Click the delete icon
3. Confirm deletion

Note: System roles cannot be deleted.

## Assigning Roles to Users

### View User Roles

1. Go to Admin → Users
2. Select a user to view their profile
3. The "Roles" tab shows their assigned roles

### Assign a Role

1. Go to Admin → Users
2. Select a user
3. Click "Assign Role"
4. Select a role from the dropdown
5. Click "Assign"

### Remove a Role

1. Go to Admin → Users
2. Select a user
3. Find the role in their roles list
4. Click "Remove"

## Implementing RBAC in Code

### Backend (API)

To protect an API endpoint with permission checks:

```python
from app.middleware.permission_check import has_permission
from app.models.permissions import PermissionEnum

@router.get("/users")
@has_permission(PermissionEnum.VIEW_USERS)
async def get_users():
    # Only accessible if user has VIEW_USERS permission
    ...
```

Multiple permission options:

```python
# Require any of the listed permissions
@has_any_permission([PermissionEnum.VIEW_USERS, PermissionEnum.VIEW_ADMIN_DASHBOARD])

# Require all permissions
@has_all_permissions([PermissionEnum.VIEW_USERS, PermissionEnum.EDIT_USER])
```

### Frontend (React/Next.js)

Use the permissions check hook:

```tsx
import { usePermissions } from '@/hooks/usePermissions';

const MyComponent = () => {
  const { hasPermission } = usePermissions();
  
  return (
    <div>
      {hasPermission('view_analytics') && (
        <AnalyticsChart />
      )}
      
      <button 
        disabled={!hasPermission('create_content')}
        onClick={createContent}
      >
        Create Content
      </button>
    </div>
  );
};
```

## Best Practices

1. **Least Privilege**: Give users only the permissions they need
2. **Role Consolidation**: Create focused roles rather than assigning individual permissions
3. **Regular Auditing**: Periodically review role assignments
4. **Documentation**: Keep documentation of what each role is for
5. **Testing**: Test permission checks to ensure they work as expected

## Troubleshooting

### Common Issues

1. **User can't access a feature they should have access to**
   - Check if the user has the appropriate role
   - Verify the role contains the required permission
   - Check if permission middleware is correctly applied to the endpoint

2. **Error "Permission denied: X required"**
   - The endpoint requires a permission the user doesn't have
   - Either assign the missing permission or use a different approach

3. **System role modifications not taking effect**
   - System roles have certain protections; check the API response for details

## Security Considerations

1. Always use the RBAC decorators for any sensitive operations
2. Keep role membership limited to what's necessary
3. Monitor and log role changes using the audit system
4. Regularly review the permissions assigned to each role 