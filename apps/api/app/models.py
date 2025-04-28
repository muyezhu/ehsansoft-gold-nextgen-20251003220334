"""
Tortoise ORM-based models for the API.
"""
from tortoise import fields, models
from app.db.models import TimeStampedModel
from app.utils.encryption import EncryptedField


class KYCVerification(TimeStampedModel):
    """Model for KYC verification."""
    
    id = fields.UUIDField(pk=True)
    user_id = fields.UUIDField(unique=True)
    status = fields.CharField(max_length=20, default="PENDING")  # PENDING, VERIFIED, REJECTED
    document_type = fields.CharField(max_length=20)  # ID_CARD, PASSPORT, DRIVER_LICENSE
    document_front = fields.CharField(max_length=255)  # URL to front of document
    document_back = fields.CharField(max_length=255, null=True)  # URL to back of document (optional)
    selfie = fields.CharField(max_length=255)  # URL to selfie with document
    rejection_reason = fields.TextField(null=True)  # Reason for rejection (if status is REJECTED)
    
    # Sensitive fields that need encryption
    national_id = fields.CharField(max_length=255, null=True)
    address = fields.CharField(max_length=255, null=True)
    phone = fields.CharField(max_length=255, null=True)
    
    # Encrypted fields
    _national_id = EncryptedField('national_id')
    _address = EncryptedField('address')
    _phone = EncryptedField('phone')
    
    class Meta:
        table = "kyc_verifications"
        
    def __str__(self):
        return f"KYC for {self.user_id} - {self.status}"


class Page(TimeStampedModel):
    """Model for CMS pages."""

    id = fields.UUIDField(pk=True)
    slug = fields.CharField(max_length=255, unique=True)
    title = fields.CharField(max_length=255)
    content = fields.TextField()
    meta_description = fields.CharField(max_length=255, null=True)
    keywords = fields.CharField(max_length=255, null=True)
    is_published = fields.BooleanField(default=True)
    
    class Meta:
        table = "pages"
    
    def __str__(self):
        return self.title
        

class Notification(TimeStampedModel):
    """Model for user notifications."""
    
    id = fields.UUIDField(pk=True)
    user_id = fields.UUIDField()
    title = fields.CharField(max_length=255)
    message = fields.TextField()
    type = fields.CharField(max_length=20)  # info, success, warning, price, order
    read = fields.BooleanField(default=False)
    action_url = fields.CharField(max_length=255, null=True)
    
    class Meta:
        table = "notifications"
        
    def __str__(self):
        return self.title


class WalletTransaction(TimeStampedModel):
    """Model for wallet transactions."""
    
    id = fields.UUIDField(pk=True)
    user_id = fields.UUIDField()
    type = fields.CharField(max_length=20)  # deposit, withdraw, buy, sell
    amount = fields.DecimalField(max_digits=18, decimal_places=6)
    currency = fields.CharField(max_length=10)  # IRT, XAU
    status = fields.CharField(max_length=20)  # pending, completed, failed
    reference_id = fields.CharField(max_length=255, null=True)
    description = fields.TextField(null=True)
    
    class Meta:
        table = "wallet_transactions"
        
    def __str__(self):
        return f"{self.type} {self.amount} {self.currency}"


class OriginalPage(TimeStampedModel):
    """
    Represents a scraped content page from the original site.
    Uses pg_trgm for fuzzy search on title and slug.
    """
    id = fields.IntField(pk=True)
    slug = fields.CharField(max_length=255, unique=True, index=True)
    title = fields.CharField(max_length=255)
    raw_html = fields.TextField()
    
    class Meta:
        table = "original_pages"
    
    def __str__(self):
        return self.title


class Order(TimeStampedModel):
    """Model for buy/sell orders."""
    
    id = fields.UUIDField(pk=True)
    user_id = fields.UUIDField()
    order_type = fields.CharField(max_length=10)  # buy, sell
    asset = fields.CharField(max_length=10)  # XAU, XAG
    quantity = fields.DecimalField(max_digits=18, decimal_places=6)
    price = fields.DecimalField(max_digits=18, decimal_places=2)
    total_amount = fields.DecimalField(max_digits=18, decimal_places=2)
    status = fields.CharField(max_length=20)  # pending, completed, canceled, failed
    completed_at = fields.DatetimeField(null=True)
    transaction_id = fields.CharField(max_length=255, null=True)
    payment_method_id = fields.CharField(max_length=255, null=True)
    wallet_address = fields.CharField(max_length=255, null=True)
    
    class Meta:
        table = "orders"
        
    def __str__(self):
        return f"{self.order_type} {self.quantity} {self.asset}"


class AutoOrder(TimeStampedModel):
    """Model for automated recurring orders."""
    
    id = fields.UUIDField(pk=True)
    user_id = fields.UUIDField()
    asset = fields.CharField(max_length=10)  # XAU, XAG
    frequency = fields.CharField(max_length=10)  # daily, weekly, monthly
    amount = fields.DecimalField(max_digits=18, decimal_places=2)
    start_date = fields.DatetimeField()
    end_date = fields.DatetimeField(null=True)
    active = fields.BooleanField(default=True)
    next_execution = fields.DatetimeField()
    
    class Meta:
        table = "auto_orders"
        
    def __str__(self):
        return f"Auto {self.frequency} buy {self.asset}"


class BankCard(TimeStampedModel):
    """Model for user bank cards and payment methods."""
    
    id = fields.UUIDField(pk=True)
    user_id = fields.UUIDField()
    bank_name = fields.CharField(max_length=100)
    card_number = fields.CharField(max_length=255)  # Increased length to accommodate encrypted data
    card_holder = fields.CharField(max_length=255)
    expiry_date = fields.CharField(max_length=255, null=True)  # Increased length for encryption
    sheba = fields.CharField(max_length=255, null=True)  # Increased length for encryption
    is_default = fields.BooleanField(default=False)
    
    # Encrypted fields
    _card_number = EncryptedField('card_number')
    _sheba = EncryptedField('sheba')
    _expiry_date = EncryptedField('expiry_date')
    
    class Meta:
        table = "bank_cards"
        
    def __str__(self):
        # Only show last 4 digits for security
        if hasattr(self, '_card_number'):
            card_num = self._card_number
            if card_num and len(card_num) >= 4:
                return f"{self.bank_name} - {card_num[-4:]}"
        return f"{self.bank_name} - ****" 