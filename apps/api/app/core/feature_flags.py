"""
Feature flags configuration for MelliGold NextGen.

This module provides a centralized place to manage feature flags,
allowing for controlled rollout of new features and versioning.
"""
from enum import Enum
from typing import Dict, Optional, Any
import os
import json
import logging

from app.core.config import settings

logger = logging.getLogger(__name__)


class FeatureFlag(str, Enum):
    """Available feature flags."""
    API_V2 = "api_v2"
    ENHANCED_KYC = "enhanced_kyc"
    NEW_TRADING_ENGINE = "new_trading_engine"
    WEBSOCKET_OPTIMIZATION = "websocket_optimization"
    ADVANCED_RISK_RULES = "advanced_risk_rules"


# Default feature flags configuration
DEFAULT_FLAGS = {
    FeatureFlag.API_V2: settings.ENVIRONMENT != "production",  # Enabled in non-production by default
    FeatureFlag.ENHANCED_KYC: False,
    FeatureFlag.NEW_TRADING_ENGINE: False,
    FeatureFlag.WEBSOCKET_OPTIMIZATION: False,
    FeatureFlag.ADVANCED_RISK_RULES: False,
}


# Feature flags with environment variable overrides
_FLAGS = {}


def _load_flags() -> Dict[str, bool]:
    """
    Load feature flags from environment variables and config.
    
    Environment variables take precedence and should be in the format:
    FEATURE_FLAG_API_V2=true
    """
    flags = DEFAULT_FLAGS.copy()
    
    # Check for JSON flags file
    flags_file = os.environ.get("FEATURE_FLAGS_FILE")
    if flags_file and os.path.exists(flags_file):
        try:
            with open(flags_file, "r") as f:
                file_flags = json.load(f)
                for flag, value in file_flags.items():
                    if flag in FeatureFlag.__members__:
                        flags[FeatureFlag(flag)] = bool(value)
        except Exception as e:
            logger.error(f"Error loading feature flags file: {e}")
    
    # Check for environment variable overrides
    for flag in FeatureFlag:
        env_key = f"FEATURE_FLAG_{flag.upper()}"
        if env_key in os.environ:
            env_value = os.environ[env_key].lower()
            flags[flag] = env_value in ("true", "1", "yes", "y", "on")
    
    return flags


def is_feature_enabled(flag: FeatureFlag) -> bool:
    """
    Check if a feature flag is enabled.
    
    Args:
        flag: Feature flag to check
        
    Returns:
        True if the feature is enabled, False otherwise
    """
    global _FLAGS
    
    # Lazy load flags if not loaded yet
    if not _FLAGS:
        _FLAGS = _load_flags()
        logger.info(f"Loaded feature flags: {_FLAGS}")
    
    return _FLAGS.get(flag, False)


def get_all_feature_flags() -> Dict[str, bool]:
    """
    Get all feature flags and their status.
    
    Returns:
        Dictionary with feature flags and their enabled status
    """
    global _FLAGS
    
    # Lazy load flags if not loaded yet
    if not _FLAGS:
        _FLAGS = _load_flags()
    
    return {flag.value: enabled for flag, enabled in _FLAGS.items()} 