import pytest
from httpx import AsyncClient
from typing import Dict


@pytest.mark.asyncio
async def test_withdraw_invalid_amount(client: AsyncClient, auth_headers: Dict[str, str]):
    data = {
        "currency": "IRT",
        "amount": -50000,
        "destination_address": "IR123456789012345678901234",
        "destination_type": "sheba"
    }
    response = await client.post("/withdraw", json=data, headers=auth_headers)
    assert response.status_code == 422


@pytest.mark.asyncio
async def test_withdraw_missing_destination(client: AsyncClient, auth_headers: Dict[str, str]):
    data = {
        "currency": "IRT",
        "amount": 50000
    }
    response = await client.post("/withdraw", json=data, headers=auth_headers)
    assert response.status_code == 422
