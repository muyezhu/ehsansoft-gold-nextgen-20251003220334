"""
Example usage of the ledger service.

This module provides examples of how to use the LedgerService to create
balanced transactions following double-entry accounting principles.
"""
from decimal import Decimal
from sqlalchemy.orm import Session

from app.services.ledger import LedgerService
from app.core.exceptions import BalanceException, DatabaseException


def deposit_example(db: Session, user_id: str, amount: Decimal):
    """
    Example of a deposit transaction.
    
    Creates a deposit transaction with balanced ledger entries:
    - Credit to user's wallet
    - Debit from the external payment system
    
    Args:
        db: Database session
        user_id: User ID receiving the deposit
        amount: Amount to deposit (positive value)
    """
    try:
        # Get the user's wallet ID (assuming one wallet per currency)
        wallet_id = db.execute(
            "SELECT id FROM wallets WHERE user_id = :user_id AND currency = 'IRT' LIMIT 1",
            {"user_id": user_id}
        ).scalar_one()
        
        # Create ledger entries that balance to zero
        # 1. Credit to user's wallet (positive)
        # 2. Debit from external payment system (negative)
        ledger_entries = [
            {
                "account_id": wallet_id,
                "account_type": "WALLET",
                "amount": amount,  # Positive value (credit)
                "description": "Deposit to wallet"
            },
            {
                "account_id": "EXTERNAL_PAYMENT",
                "account_type": "SYSTEM",
                "amount": -amount,  # Negative value (debit)
                "description": "Payment from external source"
            }
        ]
        
        # Create the transaction with balanced entries
        transaction = LedgerService.create_transaction_with_entries(
            db=db,
            user_id=user_id,
            transaction_type="DEPOSIT",
            currency="IRT",
            amount=amount,
            entries=ledger_entries,
            description="Deposit to wallet",
            reference_id=f"deposit-{user_id}-{amount}",
            metadata={"method": "bank_transfer", "source": "zarinpal"}
        )
        
        return transaction
        
    except BalanceException as e:
        # This should not happen if entries are properly balanced
        print(f"Balance error: {str(e)}")
        raise
    except DatabaseException as e:
        print(f"Database error: {str(e)}")
        raise


def withdrawal_example(db: Session, user_id: str, amount: Decimal):
    """
    Example of a withdrawal transaction.
    
    Creates a withdrawal transaction with balanced ledger entries:
    - Debit from user's wallet
    - Credit to the external payment system
    - Debit from revenue account (fee)
    - Credit to fee account
    
    Args:
        db: Database session
        user_id: User ID making the withdrawal
        amount: Amount to withdraw (positive value)
    """
    try:
        # Get the user's wallet ID
        wallet_id = db.execute(
            "SELECT id FROM wallets WHERE user_id = :user_id AND currency = 'IRT' LIMIT 1",
            {"user_id": user_id}
        ).scalar_one()
        
        # Calculate fee (e.g., 0.1% of withdrawal amount)
        fee = amount * Decimal("0.001")
        net_amount = amount - fee
        
        # Create ledger entries that balance to zero
        # 1. Debit from user's wallet (negative)
        # 2. Credit to external payment system (positive)
        # 3. Credit to fee revenue account (positive)
        ledger_entries = [
            {
                "account_id": wallet_id,
                "account_type": "WALLET",
                "amount": -amount,  # Negative value (debit)
                "description": "Withdrawal from wallet"
            },
            {
                "account_id": "EXTERNAL_PAYMENT",
                "account_type": "SYSTEM",
                "amount": net_amount,  # Positive value (credit)
                "description": "Payment to external account"
            },
            {
                "account_id": "FEE_REVENUE",
                "account_type": "REVENUE",
                "amount": fee,  # Positive value (credit)
                "description": "Withdrawal fee"
            }
        ]
        
        # Create the transaction with balanced entries
        transaction = LedgerService.create_transaction_with_entries(
            db=db,
            user_id=user_id,
            transaction_type="WITHDRAWAL",
            currency="IRT",
            amount=amount,
            entries=ledger_entries,
            description="Withdrawal to bank account",
            reference_id=f"withdrawal-{user_id}-{amount}",
            metadata={"method": "bank_transfer", "fee": str(fee)}
        )
        
        return transaction
        
    except BalanceException as e:
        print(f"Balance error: {str(e)}")
        raise
    except DatabaseException as e:
        print(f"Database error: {str(e)}")
        raise


def internal_transfer_example(db: Session, sender_id: str, recipient_id: str, amount: Decimal):
    """
    Example of an internal transfer between users.
    
    Creates a transfer transaction with balanced ledger entries:
    - Debit from sender's wallet
    - Credit to recipient's wallet
    
    Args:
        db: Database session
        sender_id: User ID sending the transfer
        recipient_id: User ID receiving the transfer
        amount: Amount to transfer (positive value)
    """
    try:
        # Get wallet IDs
        sender_wallet_id = db.execute(
            "SELECT id FROM wallets WHERE user_id = :user_id AND currency = 'XAU' LIMIT 1",
            {"user_id": sender_id}
        ).scalar_one()
        
        recipient_wallet_id = db.execute(
            "SELECT id FROM wallets WHERE user_id = :user_id AND currency = 'XAU' LIMIT 1",
            {"user_id": recipient_id}
        ).scalar_one()
        
        # Create ledger entries that balance to zero
        # 1. Debit from sender's wallet (negative)
        # 2. Credit to recipient's wallet (positive)
        ledger_entries = [
            {
                "account_id": sender_wallet_id,
                "account_type": "WALLET",
                "amount": -amount,  # Negative value (debit)
                "description": f"Transfer to user {recipient_id}"
            },
            {
                "account_id": recipient_wallet_id,
                "account_type": "WALLET",
                "amount": amount,  # Positive value (credit)
                "description": f"Transfer from user {sender_id}"
            }
        ]
        
        # Create the transaction with balanced entries
        transaction = LedgerService.create_transaction_with_entries(
            db=db,
            user_id=sender_id,
            transaction_type="TRANSFER",
            currency="XAU",
            amount=amount,
            entries=ledger_entries,
            description="Internal transfer",
            reference_id=f"transfer-{sender_id}-{recipient_id}-{amount}",
            metadata={"recipient_id": recipient_id}
        )
        
        return transaction
        
    except BalanceException as e:
        print(f"Balance error: {str(e)}")
        raise
    except DatabaseException as e:
        print(f"Database error: {str(e)}")
        raise 