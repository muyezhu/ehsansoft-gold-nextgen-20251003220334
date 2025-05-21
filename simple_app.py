#!/usr/bin/env python3
from fastapi import FastAPI, Depends, HTTPException, status, Query
from sqlmodel import Field, Session, SQLModel, create_engine, select
from typing import List, Optional, Dict, Any
from datetime import datetime
import uuid
from pydantic import BaseModel, EmailStr
import logging
import sys
import os

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[logging.StreamHandler(sys.stdout)]
)
logger = logging.getLogger(__name__)

# Database URL - use environment variable if available, but without the schema parameter
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:102030@localhost:5432/gold-nextgen")
# Remove the schema parameter if it exists as it's not supported by SQLAlchemy
if "?schema=" in DATABASE_URL:
    DATABASE_URL = DATABASE_URL.split("?schema=")[0]
logger.info(f"Connecting to database: {DATABASE_URL}")

try:
    engine = create_engine(DATABASE_URL, echo=True)
    logger.info("Database engine created successfully")
except Exception as e:
    logger.error(f"Error creating database engine: {e}")
    raise

# Models
class UserBase(SQLModel):
    email: EmailStr
    full_name: str
    is_active: bool = True
    is_verified: bool = False

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    class Config:
        orm_mode = True

class User(UserBase, table=True):
    __tablename__ = "users"
    
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    hashed_password: Optional[str] = Field(default=None)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class ProductBase(SQLModel):
    name: str
    description: Optional[str] = None
    price: float
    weight: Optional[float] = None
    is_active: bool = True

class ProductCreate(ProductBase):
    pass

class ProductResponse(ProductBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        orm_mode = True

class Product(ProductBase, table=True):
    __tablename__ = "products"
    
    id: int = Field(default=None, primary_key=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

# Dependency to get the database session
def get_session():
    with Session(engine) as session:
        yield session

# Create FastAPI app
app = FastAPI(title="MelliGold NextGen API", version="0.1.0")

# Routes
@app.get("/")
def read_root():
    return {"message": "Welcome to MelliGold NextGen API"}

@app.get("/health")
def health_check():
    return {"status": "healthy"}

# User routes
@app.post("/users/", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user(user: UserCreate, session: Session = Depends(get_session)):
    try:
        # Check if user with this email already exists
        existing_user = session.exec(select(User).where(User.email == user.email)).first()
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )
        
        # Create new user
        db_user = User(
            email=user.email,
            full_name=user.full_name,
            hashed_password=user.password,  # In a real app, hash the password
            is_active=user.is_active,
            is_verified=user.is_verified
        )
        session.add(db_user)
        session.commit()
        session.refresh(db_user)
        
        return db_user
    except Exception as e:
        logger.error(f"Error creating user: {e}")
        if isinstance(e, HTTPException):
            raise
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create user: {str(e)}"
        )

@app.get("/users/", response_model=List[UserResponse])
def read_users(
    skip: int = 0, 
    limit: int = 100, 
    email: Optional[str] = None,
    session: Session = Depends(get_session)
):
    try:
        query = select(User)
        
        # Apply filters if specified
        if email:
            query = query.where(User.email.contains(email))
        
        users = session.exec(query.offset(skip).limit(limit)).all()
        return users
    except Exception as e:
        logger.error(f"Error reading users: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to read users: {str(e)}"
        )

@app.get("/users/{user_id}", response_model=UserResponse)
def read_user(user_id: uuid.UUID, session: Session = Depends(get_session)):
    try:
        user = session.exec(select(User).where(User.id == user_id)).first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )
        return user
    except Exception as e:
        logger.error(f"Error reading user: {e}")
        if isinstance(e, HTTPException):
            raise
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to read user: {str(e)}"
        )

# Product routes
@app.post("/products/", response_model=ProductResponse, status_code=status.HTTP_201_CREATED)
def create_product(product: ProductCreate, session: Session = Depends(get_session)):
    try:
        db_product = Product(**product.dict())
        session.add(db_product)
        session.commit()
        session.refresh(db_product)
        return db_product
    except Exception as e:
        logger.error(f"Error creating product: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create product: {str(e)}"
        )

@app.get("/products/", response_model=List[ProductResponse])
def read_products(
    skip: int = 0, 
    limit: int = 100, 
    name: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    is_active: Optional[bool] = None,
    session: Session = Depends(get_session)
):
    try:
        query = select(Product)
        
        # Apply filters if specified
        if name:
            query = query.where(Product.name.contains(name))
        if min_price is not None:
            query = query.where(Product.price >= min_price)
        if max_price is not None:
            query = query.where(Product.price <= max_price)
        if is_active is not None:
            query = query.where(Product.is_active == is_active)
        
        products = session.exec(query.offset(skip).limit(limit)).all()
        return products
    except Exception as e:
        logger.error(f"Error reading products: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to read products: {str(e)}"
        )

@app.get("/products/{product_id}", response_model=ProductResponse)
def read_product(product_id: int, session: Session = Depends(get_session)):
    try:
        product = session.exec(select(Product).where(Product.id == product_id)).first()
        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product not found"
            )
        return product
    except Exception as e:
        logger.error(f"Error reading product: {e}")
        if isinstance(e, HTTPException):
            raise
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to read product: {str(e)}"
        )

@app.get("/database-info")
def database_info():
    """Return information about the database connection"""
    db_url = DATABASE_URL
    # Mask password if present
    if "://" in db_url:
        parts = db_url.split("://")
        if "@" in parts[1]:
            user_pass, rest = parts[1].split("@", 1)
            if ":" in user_pass:
                user, _ = user_pass.split(":", 1)
                masked_url = f"{parts[0]}://{user}:******@{rest}"
            else:
                masked_url = db_url
        else:
            masked_url = db_url
    else:
        masked_url = db_url
        
    return {
        "database_url": masked_url,
        "engine": str(engine.url),
        "tables": ["users", "products", "orders", "order_items"]
    }

if __name__ == "__main__":
    import uvicorn
    # Create tables
    SQLModel.metadata.create_all(engine)
    logger.info("Database tables created")
    uvicorn.run(app, host="0.0.0.0", port=8002) 