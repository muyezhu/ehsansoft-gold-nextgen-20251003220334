#!/usr/bin/env python
"""
Ledger Audit Script

This script checks all financial transactions to ensure they follow
proper double-entry accounting principles where all debits = credits.

Usage:
  python audit_ledger_balance.py [--start-date YYYY-MM-DD] [--end-date YYYY-MM-DD] [--fix] [--report-file report.json]
"""

import os
import sys
import json
import argparse
import asyncio
import logging
from datetime import datetime, timedelta
from decimal import Decimal
from pathlib import Path

# Add the parent directory to sys.path to allow importing app modules
sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent))

from app.db.session import SessionLocal
from app.services.audit import LedgerAuditService
from app.models.transaction import Transaction
from app.models.ledger import LedgerEntry

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)]
)
logger = logging.getLogger("ledger-audit")

class DecimalEncoder(json.JSONEncoder):
    """Custom JSON encoder for Decimal objects."""
    def default(self, obj):
        if isinstance(obj, Decimal):
            return float(obj)
        return super().default(obj)

async def main():
    """Main entry point for the script."""
    parser = argparse.ArgumentParser(
        description="Audit ledger entries for double-entry accounting compliance."
    )
    parser.add_argument(
        "--start-date",
        help="Start date for audit (YYYY-MM-DD)",
        type=lambda s: datetime.strptime(s, "%Y-%m-%d")
    )
    parser.add_argument(
        "--end-date",
        help="End date for audit (YYYY-MM-DD)",
        type=lambda s: datetime.strptime(s, "%Y-%m-%d")
    )
    parser.add_argument(
        "--fix",
        action="store_true",
        help="Attempt to fix unbalanced transactions by adding correction entries"
    )
    parser.add_argument(
        "--report-file",
        help="File to write the audit report to (JSON format)",
        default=None
    )
    parser.add_argument(
        "--verbose",
        action="store_true",
        help="Show detailed reports for each issue found"
    )
    args = parser.parse_args()
    
    # Create a database session
    db = SessionLocal()
    
    try:
        logger.info("Starting ledger audit...")
        
        # Run the main audit
        audit_results = await LedgerAuditService.audit_all_transactions(
            db, args.start_date, args.end_date
        )
        
        # Print audit summary
        logger.info(f"Audit complete. Results:")
        logger.info(f"  Total transactions: {audit_results['total_transactions']}")
        logger.info(f"  Balanced transactions: {audit_results['balanced_transactions']}")
        logger.info(f"  Unbalanced transactions: {audit_results['unbalanced_transactions']}")
        logger.info(f"  Ledger integrity score: {audit_results['integrity_score']}%")
        
        # If there are unbalanced transactions, show them
        if audit_results["unbalanced_transactions"] > 0:
            logger.warning("Unbalanced transaction IDs:")
            for tx_id in audit_results["unbalanced_transaction_ids"]:
                logger.warning(f"  - {tx_id}")
                
                # If verbose mode, show the details
                if args.verbose:
                    tx = db.query(Transaction).filter(Transaction.id == tx_id).first()
                    entries = db.query(LedgerEntry).filter(
                        LedgerEntry.transaction_id == tx_id
                    ).all()
                    
                    logger.warning(f"    Transaction type: {tx.transaction_type if tx else 'Unknown'}")
                    logger.warning(f"    Created at: {tx.created_at if tx else 'Unknown'}")
                    logger.warning(f"    Entries:")
                    
                    sum_amount = Decimal("0")
                    for entry in entries:
                        logger.warning(f"      {entry.account}: {entry.amount}")
                        sum_amount += entry.amount
                    
                    logger.warning(f"    Sum of entries: {sum_amount}")
            
            # If fix is enabled, try to fix the unbalanced transactions
            if args.fix:
                logger.info("Attempting to fix unbalanced transactions...")
                fixed_count = 0
                
                for tx_id in audit_results["unbalanced_transaction_ids"]:
                    if await LedgerAuditService.fix_unbalanced_transaction(db, tx_id, None):
                        fixed_count += 1
                
                logger.info(f"Fixed {fixed_count} out of {audit_results['unbalanced_transactions']} unbalanced transactions.")
                
                # Rerun audit to confirm fixes
                new_audit = await LedgerAuditService.audit_all_transactions(
                    db, args.start_date, args.end_date
                )
                logger.info(f"After fixes, ledger integrity score: {new_audit['integrity_score']}%")
        
        # Check overall ledger balance
        system_balanced = await LedgerAuditService.overall_balance_check(db)
        logger.info(f"Overall ledger system balanced: {system_balanced}")
        
        # Generate additional reports
        logger.info("Generating account totals report...")
        account_totals = await LedgerAuditService.account_totals_report(
            db, args.start_date, args.end_date
        )
        
        logger.info("Account balances:")
        for account, total in account_totals.items():
            logger.info(f"  {account}: {total}")
        
        # Generate day-end balance report if no dates specified
        if not args.start_date and not args.end_date:
            logger.info("Generating day-end balance report...")
            day_end_report = await LedgerAuditService.day_end_balance_report(db)
            logger.info(f"Day-end report for {day_end_report['date']}:")
            logger.info(f"  Is balanced: {day_end_report['is_balanced']}")
            logger.info(f"  Total transactions: {day_end_report['total_transactions']}")
            logger.info(f"  Total entries: {day_end_report['total_entries']}")
            
            if day_end_report["total_imbalance"] != 0:
                logger.warning(f"  Total imbalance: {day_end_report['total_imbalance']}")
        
        # Generate transaction entry count report
        logger.info("Generating transaction entry count report...")
        entry_count_report = await LedgerAuditService.transaction_entry_count_report(db)
        logger.info("Entry count statistics:")
        logger.info(f"  Average entries per transaction: {entry_count_report['avg_entries_per_transaction']}")
        logger.info(f"  Min entries: {entry_count_report['min_entries_per_transaction']}")
        logger.info(f"  Max entries: {entry_count_report['max_entries_per_transaction']}")
        
        if entry_count_report["single_entry_transactions"] > 0:
            logger.warning(f"  Transactions with only one entry: {entry_count_report['single_entry_transactions']}")
        
        # Combined report for writing to file
        combined_report = {
            "audit_results": audit_results,
            "system_balanced": system_balanced,
            "account_totals": {str(k): str(v) for k, v in account_totals.items()},
            "entry_count_report": entry_count_report
        }
        
        if not args.start_date and not args.end_date:
            combined_report["day_end_report"] = day_end_report
        
        # Write report to file if specified
        if args.report_file:
            with open(args.report_file, "w") as f:
                json.dump(combined_report, f, cls=DecimalEncoder, indent=2)
            logger.info(f"Written report to {args.report_file}")
        
        # Exit with error code if any unbalanced transactions found
        if audit_results["unbalanced_transactions"] > 0:
            logger.error("Audit failed: Unbalanced transactions found")
            return 1
        else:
            logger.info("Audit passed: All transactions are balanced")
            return 0
            
    except Exception as e:
        logger.error(f"Error during audit: {str(e)}")
        return 1
    finally:
        db.close()

if __name__ == "__main__":
    exit_code = asyncio.run(main())
    sys.exit(exit_code) 