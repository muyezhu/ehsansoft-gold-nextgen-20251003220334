from tortoise import Tortoise
import asyncio
from app.core.config import settings

async def test_connection():
    try:
        # Convert from SQLAlchemy format to Tortoise format
        # postgresql+psycopg://postgres:102030@localhost:5432/gold-nextgen
        # becomes
        # postgres://postgres:102030@localhost:5432/gold-nextgen
        db_url = str(settings.DATABASE_URI).replace('postgresql+psycopg', 'postgres')
        print(f"Original DATABASE_URI: {settings.DATABASE_URI}")
        print(f"Testing database connection to: {db_url}")
        
        await Tortoise.init(
            db_url=db_url,
            modules={"models": ["app.users.models", "aerich.models"]}
        )
        print("Connection successful!")
        await Tortoise.close_connections()
    except Exception as e:
        print(f"Connection failed: {e}")

if __name__ == "__main__":
    asyncio.run(test_connection()) 