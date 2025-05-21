"""
Admin routes for monitoring and managing circuit breakers.
"""

from typing import Dict, List, Any
from fastapi import APIRouter, Depends, HTTPException, Path, status

from app.dependencies.admin import require_admin_role
from app.services.auth import get_current_user, User
from app.utils.circuit_registry import circuit_registry

router = APIRouter(
    prefix="/circuits",
    tags=["Admin", "Circuit Breakers"],
    dependencies=[Depends(require_admin_role)]
)


@router.get("/", response_model=List[Dict[str, Any]])
async def get_all_circuit_states():
    """
    Get the state of all circuit breakers in the system.
    
    Returns:
        List of circuit breaker states with their metrics
    """
    return circuit_registry.get_all_states()


@router.get("/open", response_model=List[Dict[str, Any]])
async def get_open_circuits():
    """
    Get all circuit breakers that are currently open.
    
    Returns:
        List of open circuit breaker states
    """
    return circuit_registry.get_open_circuits()


@router.post("/{circuit_name}/reset", response_model=Dict[str, Any])
async def reset_circuit(circuit_name: str = Path(..., description="Name of the circuit breaker to reset")):
    """
    Force reset a circuit breaker to closed state.
    
    Args:
        circuit_name: Name of the circuit breaker
        
    Returns:
        Updated circuit breaker state
        
    Raises:
        HTTPException: If the circuit breaker does not exist
    """
    success = circuit_registry.reset_circuit(circuit_name)
    
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Circuit breaker '{circuit_name}' not found"
        )
        
    circuit = circuit_registry.get_circuit_breaker(circuit_name)
    return circuit.get_state() 