from fastapi import APIRouter

router = APIRouter(
    prefix="/users",
    tags=["Admin - Users"],
)

# Endpoints will be added here in subsequent steps.
# For example:
# @router.get("/{user_id}")
# async def get_user_details(user_id: str):
#     pass
#
# @router.patch("/{user_id}/status")
# async def update_user_status(user_id: str):
#     pass
