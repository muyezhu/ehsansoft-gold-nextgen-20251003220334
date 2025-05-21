#!/usr/bin/env python
"""
Generate a Postman collection for the MelliGold API.

This script creates a Postman collection JSON file based on the OpenAPI schema.
The collection includes all API endpoints, grouped by resource, with authentication
and example requests configured.
"""
import json
import os
import sys
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Any, Optional
import uuid

# Add the project root to the path so we can import app modules
sys.path.append(str(Path(__file__).parent.parent))

from app.core.config import settings


def generate_collection() -> Dict[str, Any]:
    """
    Generate a Postman collection for the MelliGold API.
    
    Returns:
        Dict containing the Postman collection
    """
    # Collection info
    collection = {
        "info": {
            "name": f"MelliGold API v{settings.VERSION}",
            "description": f"Gold Trading Platform API - {settings.ENVIRONMENT.capitalize()} Environment",
            "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
            "_postman_id": str(uuid.uuid4()),
            "version": settings.VERSION,
        },
        "variable": [
            {
                "key": "baseUrl",
                "value": "https://api.melligold.com/api/v1",
                "type": "string"
            },
            {
                "key": "authToken",
                "value": "",
                "type": "string"
            }
        ],
        "auth": {
            "type": "bearer",
            "bearer": [
                {
                    "key": "token",
                    "value": "{{authToken}}",
                    "type": "string"
                }
            ]
        },
        "item": generate_endpoints()
    }
    
    # Add auth folder with login requests
    collection["item"].insert(0, generate_auth_folder())
    
    return collection


def generate_auth_folder() -> Dict[str, Any]:
    """
    Generate the authentication folder with login requests.
    
    Returns:
        Dict containing the auth folder
    """
    return {
        "name": "Authentication",
        "description": "Authentication requests for obtaining access tokens",
        "item": [
            {
                "name": "Get Auth Token (Password Grant)",
                "request": {
                    "method": "POST",
                    "header": [
                        {
                            "key": "Content-Type",
                            "value": "application/json"
                        }
                    ],
                    "body": {
                        "mode": "raw",
                        "raw": json.dumps({
                            "grant_type": "password",
                            "client_id": "{{auth0ClientId}}",
                            "username": "{{username}}",
                            "password": "{{password}}",
                            "audience": "https://api.melligold.com",
                            "scope": "openid profile email"
                        }, indent=2)
                    },
                    "url": {
                        "raw": "https://{{auth0Domain}}/oauth/token",
                        "protocol": "https",
                        "host": ["{{auth0Domain}}"],
                        "path": ["oauth", "token"]
                    },
                    "description": "Exchange username and password for an access token"
                },
                "response": []
            },
            {
                "name": "Refresh Auth Token",
                "request": {
                    "method": "POST",
                    "header": [
                        {
                            "key": "Content-Type",
                            "value": "application/json"
                        }
                    ],
                    "body": {
                        "mode": "raw",
                        "raw": json.dumps({
                            "grant_type": "refresh_token",
                            "client_id": "{{auth0ClientId}}",
                            "refresh_token": "{{refreshToken}}"
                        }, indent=2)
                    },
                    "url": {
                        "raw": "https://{{auth0Domain}}/oauth/token",
                        "protocol": "https",
                        "host": ["{{auth0Domain}}"],
                        "path": ["oauth", "token"]
                    },
                    "description": "Exchange a refresh token for a new access token"
                },
                "response": []
            }
        ]
    }


def generate_endpoints() -> List[Dict[str, Any]]:
    """
    Generate Postman request items for each API endpoint.
    
    Returns:
        List of folder items containing API requests
    """
    # Create folders for different resource types
    folders = [
        # User Profile
        {
            "name": "User Profile",
            "description": "Endpoints for managing user profiles",
            "item": [
                {
                    "name": "Get My Profile",
                    "request": {
                        "method": "GET",
                        "header": [],
                        "url": {
                            "raw": "{{baseUrl}}/profile/me",
                            "host": ["{{baseUrl}}"],
                            "path": ["profile", "me"]
                        },
                        "description": "Get the current user's profile"
                    },
                    "response": []
                },
                {
                    "name": "Update My Profile",
                    "request": {
                        "method": "PUT",
                        "header": [
                            {
                                "key": "Content-Type",
                                "value": "application/json"
                            }
                        ],
                        "body": {
                            "mode": "raw",
                            "raw": json.dumps({
                                "full_name": "John Doe",
                                "short_name": "John",
                                "phone_number": "+1234567890",
                                "address": "123 Main St"
                            }, indent=2)
                        },
                        "url": {
                            "raw": "{{baseUrl}}/profile/me",
                            "host": ["{{baseUrl}}"],
                            "path": ["profile", "me"]
                        },
                        "description": "Update the current user's profile"
                    },
                    "response": []
                },
                {
                    "name": "Update Preferences",
                    "request": {
                        "method": "PUT",
                        "header": [
                            {
                                "key": "Content-Type",
                                "value": "application/json"
                            }
                        ],
                        "body": {
                            "mode": "raw",
                            "raw": json.dumps({
                                "language": "en",
                                "theme": "dark",
                                "currency": "irt",
                                "gold_unit": "gram",
                                "notifications": {
                                    "email": True,
                                    "push": False,
                                    "sms": True
                                }
                            }, indent=2)
                        },
                        "url": {
                            "raw": "{{baseUrl}}/profile/me/preferences",
                            "host": ["{{baseUrl}}"],
                            "path": ["profile", "me", "preferences"]
                        },
                        "description": "Update the current user's preferences"
                    },
                    "response": []
                }
            ]
        },
        
        # Wallet
        {
            "name": "Wallet",
            "description": "Endpoints for managing user wallets",
            "item": [
                {
                    "name": "Get Wallet Balances",
                    "request": {
                        "method": "GET",
                        "header": [],
                        "url": {
                            "raw": "{{baseUrl}}/wallet/balances",
                            "host": ["{{baseUrl}}"],
                            "path": ["wallet", "balances"]
                        },
                        "description": "Get the current user's wallet balances"
                    },
                    "response": []
                },
                {
                    "name": "Get Wallet Transactions",
                    "request": {
                        "method": "GET",
                        "header": [],
                        "url": {
                            "raw": "{{baseUrl}}/wallet/transactions?limit=20&offset=0",
                            "host": ["{{baseUrl}}"],
                            "path": ["wallet", "transactions"],
                            "query": [
                                {
                                    "key": "limit",
                                    "value": "20"
                                },
                                {
                                    "key": "offset",
                                    "value": "0"
                                },
                                {
                                    "key": "currency",
                                    "value": "XAU",
                                    "disabled": True
                                },
                                {
                                    "key": "type",
                                    "value": "deposit",
                                    "disabled": True
                                }
                            ]
                        },
                        "description": "Get the current user's wallet transactions"
                    },
                    "response": []
                }
            ]
        },
        
        # Transactions
        {
            "name": "Transactions",
            "description": "Endpoints for financial transactions",
            "item": [
                {
                    "name": "Create Deposit",
                    "request": {
                        "method": "POST",
                        "header": [
                            {
                                "key": "Content-Type",
                                "value": "application/json"
                            }
                        ],
                        "body": {
                            "mode": "raw",
                            "raw": json.dumps({
                                "amount": 1000000,
                                "currency": "IRT",
                                "payment_method_id": 1,
                                "description": "Deposit via bank transfer"
                            }, indent=2)
                        },
                        "url": {
                            "raw": "{{baseUrl}}/transactions/deposit",
                            "host": ["{{baseUrl}}"],
                            "path": ["transactions", "deposit"]
                        },
                        "description": "Create a new deposit transaction"
                    },
                    "response": []
                },
                {
                    "name": "Create Withdrawal",
                    "request": {
                        "method": "POST",
                        "header": [
                            {
                                "key": "Content-Type",
                                "value": "application/json"
                            },
                            {
                                "key": "Idempotency-Key",
                                "value": "{{$guid}}"
                            }
                        ],
                        "body": {
                            "mode": "raw",
                            "raw": json.dumps({
                                "amount": 500000,
                                "currency": "IRT",
                                "payment_method_id": 1,
                                "description": "Withdrawal to bank account"
                            }, indent=2)
                        },
                        "url": {
                            "raw": "{{baseUrl}}/transactions/withdraw",
                            "host": ["{{baseUrl}}"],
                            "path": ["transactions", "withdraw"]
                        },
                        "description": "Create a new withdrawal transaction"
                    },
                    "response": []
                },
                {
                    "name": "Get Transaction History",
                    "request": {
                        "method": "GET",
                        "header": [],
                        "url": {
                            "raw": "{{baseUrl}}/transactions/history?limit=20&offset=0&use_cursor=false",
                            "host": ["{{baseUrl}}"],
                            "path": ["transactions", "history"],
                            "query": [
                                {
                                    "key": "limit",
                                    "value": "20"
                                },
                                {
                                    "key": "offset",
                                    "value": "0"
                                },
                                {
                                    "key": "use_cursor",
                                    "value": "false"
                                },
                                {
                                    "key": "transaction_type",
                                    "value": "deposit",
                                    "disabled": True
                                },
                                {
                                    "key": "currency",
                                    "value": "IRT",
                                    "disabled": True
                                },
                                {
                                    "key": "status",
                                    "value": "completed",
                                    "disabled": True
                                }
                            ]
                        },
                        "description": "Get transaction history with pagination"
                    },
                    "response": []
                },
                {
                    "name": "Get Transaction by ID",
                    "request": {
                        "method": "GET",
                        "header": [],
                        "url": {
                            "raw": "{{baseUrl}}/transactions/{{transactionId}}",
                            "host": ["{{baseUrl}}"],
                            "path": ["transactions", "{{transactionId}}"]
                        },
                        "description": "Get a specific transaction by ID"
                    },
                    "response": []
                }
            ]
        },
        
        # Trading
        {
            "name": "Trading",
            "description": "Endpoints for trading operations",
            "item": [
                {
                    "name": "Get Current Price",
                    "request": {
                        "method": "GET",
                        "header": [],
                        "url": {
                            "raw": "{{baseUrl}}/prices/current",
                            "host": ["{{baseUrl}}"],
                            "path": ["prices", "current"]
                        },
                        "description": "Get the current gold price"
                    },
                    "response": []
                },
                {
                    "name": "Get Price History",
                    "request": {
                        "method": "GET",
                        "header": [],
                        "url": {
                            "raw": "{{baseUrl}}/prices/history?period=day",
                            "host": ["{{baseUrl}}"],
                            "path": ["prices", "history"],
                            "query": [
                                {
                                    "key": "period",
                                    "value": "day"
                                }
                            ]
                        },
                        "description": "Get price history for a specified period"
                    },
                    "response": []
                },
                {
                    "name": "Create Order",
                    "request": {
                        "method": "POST",
                        "header": [
                            {
                                "key": "Content-Type",
                                "value": "application/json"
                            }
                        ],
                        "body": {
                            "mode": "raw",
                            "raw": json.dumps({
                                "order_type": "buy",
                                "asset": "XAU",
                                "quantity": "10",
                                "price": "30000000",
                                "total": "300000000",
                                "currency": "IRT"
                            }, indent=2)
                        },
                        "url": {
                            "raw": "{{baseUrl}}/orders",
                            "host": ["{{baseUrl}}"],
                            "path": ["orders"]
                        },
                        "description": "Create a new order"
                    },
                    "response": []
                },
                {
                    "name": "Get Orders",
                    "request": {
                        "method": "GET",
                        "header": [],
                        "url": {
                            "raw": "{{baseUrl}}/orders?limit=20&offset=0",
                            "host": ["{{baseUrl}}"],
                            "path": ["orders"],
                            "query": [
                                {
                                    "key": "limit",
                                    "value": "20"
                                },
                                {
                                    "key": "offset",
                                    "value": "0"
                                },
                                {
                                    "key": "status",
                                    "value": "pending",
                                    "disabled": True
                                },
                                {
                                    "key": "order_type",
                                    "value": "buy",
                                    "disabled": True
                                }
                            ]
                        },
                        "description": "Get user orders with pagination"
                    },
                    "response": []
                }
            ]
        },
        
        # KYC
        {
            "name": "KYC",
            "description": "Endpoints for know-your-customer verification",
            "item": [
                {
                    "name": "Get KYC Status",
                    "request": {
                        "method": "GET",
                        "header": [],
                        "url": {
                            "raw": "{{baseUrl}}/kyc/status",
                            "host": ["{{baseUrl}}"],
                            "path": ["kyc", "status"]
                        },
                        "description": "Get the current user's KYC verification status"
                    },
                    "response": []
                },
                {
                    "name": "Start KYC Process",
                    "request": {
                        "method": "POST",
                        "header": [
                            {
                                "key": "Content-Type",
                                "value": "application/json"
                            }
                        ],
                        "body": {
                            "mode": "raw",
                            "raw": json.dumps({
                                "first_name": "John",
                                "last_name": "Doe",
                                "country": "IR",
                                "document_type": "PASSPORT"
                            }, indent=2)
                        },
                        "url": {
                            "raw": "{{baseUrl}}/kyc/start",
                            "host": ["{{baseUrl}}"],
                            "path": ["kyc", "start"]
                        },
                        "description": "Start the KYC verification process"
                    },
                    "response": []
                }
            ]
        },
        
        # System
        {
            "name": "System",
            "description": "System and health check endpoints",
            "item": [
                {
                    "name": "Health Check",
                    "request": {
                        "method": "GET",
                        "header": [],
                        "url": {
                            "raw": "{{baseUrl}}/health",
                            "host": ["{{baseUrl}}"],
                            "path": ["health"]
                        },
                        "description": "Check the health status of the API"
                    },
                    "response": []
                },
                {
                    "name": "Version",
                    "request": {
                        "method": "GET",
                        "header": [],
                        "url": {
                            "raw": "{{baseUrl}}/version",
                            "host": ["{{baseUrl}}"],
                            "path": ["version"]
                        },
                        "description": "Get the current API version"
                    },
                    "response": []
                }
            ]
        }
    ]
    
    return folders


def main():
    """Generate Postman collection and save to file."""
    output_dir = Path(__file__).parent.parent / "docs"
    output_dir.mkdir(exist_ok=True)
    
    # Generate collection
    collection = generate_collection()
    
    # Save to file
    output_file = output_dir / f"melligold_api_v{settings.VERSION}_postman_collection.json"
    with open(output_file, "w") as f:
        json.dump(collection, f, indent=2)
    
    print(f"Generated Postman collection: {output_file}")
    
    # Generate environment files for different environments
    environments = ["development", "staging", "production"]
    
    for env in environments:
        env_file = output_dir / f"melligold_api_{env}_environment.json"
        
        # Base URL based on environment
        base_url = "https://api.melligold.com/api/v1"
        if env == "development":
            base_url = "http://localhost:8000/api/v1"
        elif env == "staging":
            base_url = "https://api.staging.melligold.com/api/v1"
        
        environment = {
            "id": str(uuid.uuid4()),
            "name": f"MelliGold API - {env.capitalize()}",
            "values": [
                {
                    "key": "baseUrl",
                    "value": base_url,
                    "type": "default",
                    "enabled": True
                },
                {
                    "key": "auth0Domain",
                    "value": "melligold.eu.auth0.com",
                    "type": "default",
                    "enabled": True
                },
                {
                    "key": "auth0ClientId",
                    "value": "YOUR_CLIENT_ID",
                    "type": "default",
                    "enabled": True
                },
                {
                    "key": "username",
                    "value": "test@example.com",
                    "type": "default",
                    "enabled": True
                },
                {
                    "key": "password",
                    "value": "YOUR_PASSWORD",
                    "type": "secret",
                    "enabled": True
                },
                {
                    "key": "authToken",
                    "value": "",
                    "type": "secret",
                    "enabled": True
                },
                {
                    "key": "refreshToken",
                    "value": "",
                    "type": "secret",
                    "enabled": True
                },
                {
                    "key": "transactionId",
                    "value": "12345",
                    "type": "default",
                    "enabled": True
                }
            ]
        }
        
        with open(env_file, "w") as f:
            json.dump(environment, f, indent=2)
        
        print(f"Generated environment file: {env_file}")


if __name__ == "__main__":
    main() 