"""
Circuit breaker registry for centralized circuit breaker management.

This module allows tracking and monitoring of all circuit breakers in the application.
"""

import logging
from typing import Dict, List, Any, Optional

from .circuit_breaker import CircuitBreaker

# Configure logger
logger = logging.getLogger(__name__)


class CircuitRegistry:
    """
    Registry for circuit breakers in the application.
    
    Allows centralized tracking and monitoring of circuit breakers.
    """
    
    _instance = None
    
    def __new__(cls):
        """Implement as singleton."""
        if cls._instance is None:
            cls._instance = super(CircuitRegistry, cls).__new__(cls)
            cls._instance._circuit_breakers = {}
        return cls._instance
    
    def register(self, circuit_breaker: CircuitBreaker) -> None:
        """
        Register a circuit breaker with the registry.
        
        Args:
            circuit_breaker: The circuit breaker to register
        """
        self._circuit_breakers[circuit_breaker.name] = circuit_breaker
        logger.info(f"Registered circuit breaker: {circuit_breaker.name}")
    
    def get_circuit_breaker(self, name: str) -> Optional[CircuitBreaker]:
        """
        Get a circuit breaker by name.
        
        Args:
            name: Name of the circuit breaker
            
        Returns:
            The circuit breaker if found, None otherwise
        """
        return self._circuit_breakers.get(name)
    
    def get_all_circuits(self) -> Dict[str, CircuitBreaker]:
        """
        Get all registered circuit breakers.
        
        Returns:
            Dictionary of circuit breakers by name
        """
        return self._circuit_breakers.copy()
    
    def get_all_states(self) -> List[Dict[str, Any]]:
        """
        Get the state of all registered circuit breakers.
        
        Returns:
            List of circuit breaker states
        """
        return [cb.get_state() for cb in self._circuit_breakers.values()]
    
    def get_open_circuits(self) -> List[Dict[str, Any]]:
        """
        Get all circuit breakers that are currently open.
        
        Returns:
            List of open circuit breaker states
        """
        return [
            cb.get_state() 
            for cb in self._circuit_breakers.values() 
            if cb.state.value == "OPEN"
        ]
    
    def reset_circuit(self, name: str) -> bool:
        """
        Force reset of a circuit breaker.
        
        Args:
            name: Name of the circuit breaker to reset
            
        Returns:
            True if the circuit was found and reset, False otherwise
        """
        circuit = self.get_circuit_breaker(name)
        if circuit:
            circuit._reset()
            logger.info(f"Manually reset circuit breaker: {name}")
            return True
        return False


# Singleton instance
circuit_registry = CircuitRegistry() 