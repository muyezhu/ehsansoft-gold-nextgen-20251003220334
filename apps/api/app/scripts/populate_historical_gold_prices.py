import asyncio
import os
import sys
import random
from datetime import datetime, timedelta, timezone
from decimal import Decimal

# --- Path Setup ---
# Adjust the number of `os.path.join` and `os.path.dirname` calls based on this script's final location
# Assuming script is in /app/apps/api/app/scripts/
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
# To reach /app/ (the project root where top-level packages like 'app' or 'apps' might be if PYTHONPATH is set from there)
# or more specifically to reach a point where `from app.db.session...` works.
# If /app/apps/api is the main source root for `app` module:
PROJECT_ROOT_FOR_APP = os.path.abspath(os.path.join(SCRIPT_DIR, '..')) # This makes /app/apps/api/app the root for 'app'
sys.path.append(PROJECT_ROOT_FOR_APP)
# If 'apps.api.app' is how modules are structured:
# PROJECT_ROOT_FOR_APPS = os.path.abspath(os.path.join(SCRIPT_DIR, '../../..')) # This makes /app/ the root for 'apps'
# sys.path.append(PROJECT_ROOT_FOR_APPS)

# Try to import after path setup
try:
    from app.db.session import SessionLocal
    from app.models.price_tick import GoldPriceTick
except ImportError as e:
    print(f"Error importing application modules: {e}")
    print(f"Current sys.path: {sys.path}")
    print("Please ensure the PROJECT_ROOT_FOR_APP is set correctly relative to the script's location.")
    sys.exit(1)

def populate_data(num_days=30, interval_hours=1):
    """
    Populates the gold_price_tick table with mock historical data.
    """
    print("Starting to populate historical gold price data...")
    db = None  # Initialize db to None for finally block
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

        base_price = Decimal("65.00")  # Example base price for gold per gram

        # Timestamps should be float (Unix timestamps)
        end_datetime = datetime.now(timezone.utc)
        start_datetime = end_datetime - timedelta(days=num_days)

        current_datetime = start_datetime

        print(f"Generating data from {start_datetime} to {end_datetime} at {interval_hours}-hour intervals.")

        ticks_to_insert = []
        count = 0
        while current_datetime < end_datetime:
            # Generate price with variation
            # Simple trend: slightly increasing price over time
            time_progress_factor = (current_datetime - start_datetime).total_seconds() / \
                                   (end_datetime - start_datetime).total_seconds()
            current_base_price = base_price * (Decimal("1") + Decimal(str(time_progress_factor * 0.1))) # Up to 10% increase over the period

            price_random_factor = Decimal(str(random.uniform(-0.03, 0.03))) # +/- 3% random noise
            price = current_base_price * (Decimal("1") + price_random_factor)
            price = price.quantize(Decimal("0.01"))

            volume = Decimal(str(random.uniform(1000, 50000))).quantize(Decimal("0.01"))

            # GoldPriceTick model expects timestamp as float
            tick_data = {
                "timestamp": current_datetime.timestamp(),
                "price": price,
                "volume": volume
            }
            ticks_to_insert.append(tick_data)

            current_datetime += timedelta(hours=interval_hours)
            count +=1
            if count % 100 == 0: # Log progress
                print(f"Generated {count} ticks...")

        if ticks_to_insert:
            print(f"\nAttempting to insert {len(ticks_to_insert)} new mock historical gold price ticks...")
            # Using bulk_insert_mappings for efficiency
            db.bulk_insert_mappings(GoldPriceTick, ticks_to_insert)
            db.commit()
            print(f"Successfully inserted {len(ticks_to_insert)} records into 'gold_price_tick'.")
        else:
            print("No new ticks were generated to insert.")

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
    # To run this script, ensure your database is running and accessible,
    # and the necessary tables (especially gold_price_tick) have been created by migrations.

    # Standard asyncio boilerplate for running an async main if needed, but SessionLocal can often be used synchronously in scripts.
    # If SessionLocal or other parts require an event loop:
    # loop = asyncio.get_event_loop()
    # loop.run_until_complete(populate_data(num_days=30, interval_hours=1))

    # For synchronous SessionLocal (common in scripts):
    populate_data(num_days=30, interval_hours=1)

    # To make this script executable:
    # chmod +x apps/api/app/scripts/populate_historical_gold_prices.py
    # And run from the project root or ensure PYTHONPATH is set correctly.
    # Example execution from /app/apps/api :
    # python app/scripts/populate_historical_gold_prices.py
    # Or from /app :
    # python apps/api/app/scripts/populate_historical_gold_prices.py (if PYTHONPATH is set to /app)
