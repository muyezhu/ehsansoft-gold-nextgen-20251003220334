"""
Tests for the Role-Based Access Control (RBAC) system.

This module contains tests for the permission models, role management,
and access control mechanisms.
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.permissions import Role, UserRole, PermissionEnum
from app.models.user import User
from app.middleware.permission_check import user_has_permission
from app.core.config import settings


def test_create_role(db: Session, client: TestClient, admin_token_headers):
    """Test role creation through the API"""
    # Create a test role
    role_data = {
        "name": "test_role",
        "description": "Test role for unit testing",
        "permissions": [PermissionEnum.VIEW_USERS.value, PermissionEnum.VIEW_ORDERS.value]
    }
    
    response = client.post(
        f"{settings.API_V1_STR}/admin/roles",
        headers=admin_token_headers,
        json=role_data
    )
    
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == role_data["name"]
    assert data["description"] == role_data["description"]
    assert set(data["permissions"]) == set(role_data["permissions"])
    
    # Verify role exists in database
    role = db.query(Role).filter(Role.name == role_data["name"]).first()
    assert role is not None
    assert role.description == role_data["description"]
    assert set(role.permissions) == set(role_data["permissions"])


def test_assign_role_to_user(db: Session, client: TestClient, admin_token_headers, test_user):
    """Test assigning a role to a user"""
    # First create a role
    role = Role(
        name="tester_role",
        description="Role for testers",
        permissions=[PermissionEnum.VIEW_USERS.value, PermissionEnum.VIEW_ORDERS.value]
    )
    db.add(role)
    db.commit()
    db.refresh(role)
    
    # Assign role to user
    response = client.post(
        f"{settings.API_V1_STR}/admin/roles/assign",
        headers=admin_token_headers,
        json={"user_id": test_user.id, "role_id": role.id}
    )
    
    assert response.status_code == 201
    
    # Verify role assignment in database
    user_role = db.query(UserRole).filter(
        UserRole.user_id == test_user.id,
        UserRole.role_id == role.id
    ).first()
    
    assert user_role is not None
    
    # Refresh user from database
    db.refresh(test_user)
    
    # Check if user has the permissions from the role
    assert user_has_permission(test_user, PermissionEnum.VIEW_USERS)
    assert user_has_permission(test_user, PermissionEnum.VIEW_ORDERS)
    assert not user_has_permission(test_user, PermissionEnum.DELETE_USER)


def test_permission_checks(db: Session):
    """Test permission checking functions"""
    # Create test user
    user = User(
        id="test123",
        email="test_permissions@example.com",
        auth0_id="auth0|test123",
        full_name="Test Permission User"
    )
    db.add(user)
    db.commit()
    
    # Create role with permissions
    role = Role(
        name="permission_test_role",
        description="Role for testing permissions",
        permissions=[
            PermissionEnum.VIEW_USERS.value, 
            PermissionEnum.VIEW_ORDERS.value
        ]
    )
    db.add(role)
    db.commit()
    
    # Assign role to user
    user_role = UserRole(
        user_id=user.id,
        role_id=role.id
    )
    db.add(user_role)
    db.commit()
    
    # Refresh user to get relationship
    db.refresh(user)
    
    # Test permission checks
    assert user.has_permission(PermissionEnum.VIEW_USERS.value)
    assert user.has_permission(PermissionEnum.VIEW_ORDERS.value)
    assert not user.has_permission(PermissionEnum.DELETE_USER.value)
    
    # Test getting all permissions
    permissions = user.get_permissions()
    assert PermissionEnum.VIEW_USERS.value in permissions
    assert PermissionEnum.VIEW_ORDERS.value in permissions
    assert PermissionEnum.DELETE_USER.value not in permissions
    
    # Test superuser override
    user.is_superuser = True
    db.commit()
    
    assert user.has_permission(PermissionEnum.DELETE_USER.value)
    assert PermissionEnum.DELETE_USER.value in user.get_permissions()


def test_protected_endpoint_access(client: TestClient, db: Session, test_user):
    """Test that protected endpoints enforce permissions correctly"""
    # Create roles with different permissions
    admin_role = Role(
        name="admin_test_role",
        description="Admin role for testing",
        permissions=[PermissionEnum.VIEW_ADMIN_DASHBOARD.value]
    )
    db.add(admin_role)
    
    user_role = Role(
        name="user_test_role",
        description="Regular user role for testing",
        permissions=[PermissionEnum.VIEW_ORDERS.value]
    )
    db.add(user_role)
    db.commit()
    
    # Get user without admin role
    user_token_headers = {"Authorization": f"Bearer {create_access_token(test_user.id)}"}
    
    # Try to access admin endpoint without permission
    response = client.get(
        f"{settings.API_V1_STR}/admin/dashboard",
        headers=user_token_headers
    )
    assert response.status_code == 403  # Permission denied
    
    # Assign admin role
    user_role = UserRole(
        user_id=test_user.id,
        role_id=admin_role.id
    )
    db.add(user_role)
    db.commit()
    
    # Now try again with admin role
    response = client.get(
        f"{settings.API_V1_STR}/admin/dashboard",
        headers=user_token_headers
    )
    assert response.status_code == 200  # Access granted


# Helper function for tests
def create_access_token(user_id: str) -> str:
    """Create a test JWT token"""
    from app.core.auth import create_access_token
    
    return create_access_token(
        data={"sub": str(user_id)},
        expires_delta=60 * 60 * 24  # 1 day
    ) 