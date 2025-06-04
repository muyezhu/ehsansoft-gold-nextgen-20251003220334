import asyncio
import os
import sys
from datetime import datetime, timedelta, timezone
from decimal import Decimal

# --- Path Setup ---
# Adjust the number of `os.path.join` and `os.path.dirname` calls based on this script's final location
# Assuming script is in /app/apps/api/app/scripts/
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
# To reach /app/ (the project root where top-level packages like 'app' or 'apps' might be if PYTHONPATH is set from there)
# or more specifically to reach a point where `from app.db.session...` works.
# If /app/apps/api is the main source root for `app` module:
PROJECT_ROOT_FOR_APP = os.path.abspath(
    os.path.join(SCRIPT_DIR, "..")
)  # This makes /app/apps/api/app the root for 'app'
sys.path.append(PROJECT_ROOT_FOR_APP)
# If 'apps.api.app' is how modules are structured:
# PROJECT_ROOT_FOR_APPS = os.path.abspath(os.path.join(SCRIPT_DIR, '../../..')) # This makes /app/ the root for 'apps'
# sys.path.append(PROJECT_ROOT_FOR_APPS)

# Try to import after path setup
try:
    from app.db.session import SessionLocal
    from app.models.price_tick import GoldPriceTick
    from app.ext_services.price_feed import PriceFeedClient
except ImportError as e:
    print(f"Error importing application modules: {e}")
    print(f"Current sys.path: {sys.path}")
    print(
        "Please ensure the PROJECT_ROOT_FOR_APP is set correctly relative to the script's location."
    )
    sys.exit(1)


async def populate_data(num_days: int = 30, interval_hours: int = 1):
    """Populate the gold_price_tick table with historical data from the price feed."""

    print("Starting to populate historical gold price data...")
    db = None
    try:
        db = SessionLocal()

        # Check if there's any data already to avoid re-populating very naively
        # A more robust check would be for specific date ranges.
        if db.query(GoldPriceTick).first() is not None:
            print("Data already exists in gold_price_tick. Skipping population.")
            # Alternative: Delete existing data in the range
            # print("Deleting existing data in the target date range...")
            # end_delete_time = datetime.now(timezone.utc)
            # start_delete_time = end_delete_time - timedelta(days=num_days)
            # db.query(GoldPriceTick).filter(
            #     GoldPriceTick.timestamp >= start_delete_time.timestamp(),
            #     GoldPriceTick.timestamp <= end_delete_time.timestamp()
            # ).delete(synchronize_session=False)
            # db.commit()
            # print("Existing data deleted.")
            # return # or continue to populate

        end_datetime = datetime.now(timezone.utc)
        start_datetime = end_datetime - timedelta(days=num_days)

        interval = "hourly" if interval_hours <= 1 else "daily"

        client = PriceFeedClient()
        history = await client.get_gold_price_history(
            start_date=start_datetime.strftime("%Y-%m-%d"),
            end_date=end_datetime.strftime("%Y-%m-%d"),
            interval=interval,
        )

        ticks_to_insert = [
            {
                "timestamp": point["timestamp"],
                "price": Decimal(str(point["price"])),
                "volume": Decimal("0"),
            }
            for point in history
        ]

        if ticks_to_insert:
            print(f"Inserting {len(ticks_to_insert)} historical price ticks...")
            db.bulk_insert_mappings(GoldPriceTick, ticks_to_insert)
            db.commit()
            print("Insertion complete.")
        else:
            print("No historical data returned from provider.")

    except Exception as e:
        print(f"An error occurred: {e}")
        if db:
            db.rollback()
        # Re-raise the exception if you want the script to exit with an error code
        # raise
    finally:
        if db:
            db.close()
            print("Database session closed.")


if __name__ == "__main__":
    # Example: Populate 30 days of hourly data
    asyncio.run(populate_data(num_days=30, interval_hours=1))

    # To make this script executable:
    # chmod +x apps/api/app/scripts/populate_historical_gold_prices.py
    # And run from the project root or ensure PYTHONPATH is set correctly.
    # Example execution from /app/apps/api :
    # python app/scripts/populate_historical_gold_prices.py
    # Or from /app :
    # python apps/api/app/scripts/populate_historical_gold_prices.py (if PYTHONPATH is set to /app)
