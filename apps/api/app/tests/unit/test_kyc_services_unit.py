import pytest
from unittest import mock # For MagicMock and AsyncMock
from typing import List, Dict, Any, Optional

from sqlalchemy.ext.asyncio import AsyncSession # For type hinting mock db_session
from fastapi import HTTPException, status

# Models and Enums to be mocked or used in request data
from app.models.user import User
from app.models.kyc import KYCVerification, KYCDocument, KYCVerificationStatus, KYCDocumentType
from app.services.kyc import (
    submit_documents_by_url,
    SubmitDocumentsByUrlRequest,
    DocumentItemByUrl,
    SumSubLevelName # If needed for KYCVerification mock
)
from app.core.failure_handling import ExternalAPIError, FailureType


# --- Fixtures for Unit Tests ---

@pytest.fixture
def mock_db_session() -> mock.MagicMock:
    """Provides a MagicMock for AsyncSession, simulating database operations."""
    session = mock.MagicMock(spec=AsyncSession)
    session.add = mock.MagicMock()
    session.commit = mock.AsyncMock() # Simulate async commit
    session.refresh = mock.AsyncMock() # Simulate async refresh
    session.rollback = mock.AsyncMock() # Simulate async rollback
    return session

@pytest.fixture
def mock_current_user() -> User:
    """Provides a mock User object."""
    user = User(
        id="unit_test_user_1",
        email="unituser@example.com",
        first_name="Unit",
        last_name="TestUser",
        # Add other necessary fields for User model
        has_completed_kyc=False,
        kyc_level=0,
        hashed_password="testpassword" # Example, if needed
    )
    return user

@pytest.fixture
def sample_doc_items() -> List[DocumentItemByUrl]:
    return [
        DocumentItemByUrl(
            s3_url="https://s3.example.com/doc1.pdf",
            document_type=KYCDocumentType.PASSPORT,
            country_iso2="US",
            metadata={"page": "front"}
        ),
        DocumentItemByUrl(
            s3_url="https://s3.example.com/selfie.jpg",
            document_type=KYCDocumentType.SELFIE,
            country_iso2="US", # Country often not relevant for selfie but good to have
        )
    ]

# --- Unit Tests for submit_documents_by_url ---

@pytest.mark.asyncio
@mock.patch("app.services.kyc.KYCVerification.get_by_applicant_id", new_callable=mock.AsyncMock)
@mock.patch("app.services.kyc.make_sumsub_request", new_callable=mock.AsyncMock)
@mock.patch("app.services.kyc.uuid.uuid4") # To control KYCDocument IDs
async def test_submit_documents_successful(
    mock_uuid4: mock.MagicMock,
    mock_make_sumsub_request: mock.AsyncMock,
    mock_get_kyc_verification: mock.AsyncMock,
    mock_db_session: mock.MagicMock,
    mock_current_user: User,
    sample_doc_items: List[DocumentItemByUrl]
):
    """Test successful submission of multiple documents."""
    applicant_id = "test_applicant_id_success"
    mock_uuid4.side_effect = [f"uuid_doc_{i}" for i in range(len(sample_doc_items))]

    # Mock KYCVerification found and matching current user
    mock_kyc_verification_record = mock.MagicMock(spec=KYCVerification)
    mock_kyc_verification_record.user_id = mock_current_user.id
    mock_get_kyc_verification.return_value = mock_kyc_verification_record

    # Mock SumSub API success for all documents
    mock_make_sumsub_request.return_value = {"status": "ok"} # Simplified success response

    request_payload = SubmitDocumentsByUrlRequest(applicant_id=applicant_id, documents=sample_doc_items)

    response = await submit_documents_by_url(request_payload, mock_db_session, mock_current_user)

    assert response.success is True
    assert response.message == "All documents submitted successfully."
    assert len(response.details) == len(sample_doc_items)
    for detail in response.details:
        assert detail["status"] == "submitted_to_sumsub_successfully"

    # Assertions for make_sumsub_request calls
    assert mock_make_sumsub_request.call_count == len(sample_doc_items)
    for i, doc_item in enumerate(sample_doc_items):
        expected_sumsub_url = f"/resources/applicants/{applicant_id}/docsets/-/images"
        call_args = mock_make_sumsub_request.call_args_list[i]
        assert call_args.args[0] == "POST"
        assert call_args.args[1] == expected_sumsub_url

        expected_payload_metadata = {
            "idDocType": doc_item.document_type.value,
            "country": doc_item.country_iso2
        }
        assert call_args.kwargs["payload"]["metadata"] == expected_payload_metadata
        assert call_args.kwargs["payload"]["url"] == str(doc_item.s3_url)

    # Assertions for KYCDocument creation and db operations
    assert mock_db_session.add.call_count == len(sample_doc_items)
    mock_db_session.commit.assert_called_once()


@pytest.mark.asyncio
@mock.patch("app.services.kyc.KYCVerification.get_by_applicant_id", new_callable=mock.AsyncMock)
@mock.patch("app.services.kyc.make_sumsub_request", new_callable=mock.AsyncMock)
@mock.patch("app.services.kyc.uuid.uuid4")
async def test_submit_documents_sumsub_api_error_for_one_doc(
    mock_uuid4: mock.MagicMock,
    mock_make_sumsub_request: mock.AsyncMock,
    mock_get_kyc_verification: mock.AsyncMock,
    mock_db_session: mock.MagicMock,
    mock_current_user: User,
    sample_doc_items: List[DocumentItemByUrl]
):
    """Test when SumSub API returns an error for one document."""
    applicant_id = "test_applicant_id_partial_fail"
    mock_uuid4.side_effect = [f"uuid_doc_{i}" for i in range(len(sample_doc_items))]

    mock_kyc_verification_record = mock.MagicMock(spec=KYCVerification)
    mock_kyc_verification_record.user_id = mock_current_user.id
    mock_get_kyc_verification.return_value = mock_kyc_verification_record

    # Simulate success for the first doc, failure for the second
    error_detail = "SumSub test error"
    mock_make_sumsub_request.side_effect = [
        {"status": "ok"}, # Success for doc1
        ExternalAPIError(message=error_detail, service="sumsub", failure_type=FailureType.REQUEST_FAILED, detail=error_detail) # Failure for doc2
    ]

    request_payload = SubmitDocumentsByUrlRequest(applicant_id=applicant_id, documents=sample_doc_items)
    response = await submit_documents_by_url(request_payload, mock_db_session, mock_current_user)

    assert response.success is False
    assert "Some documents failed to submit or process" in response.message
    assert len(response.details) == len(sample_doc_items)
    assert response.details[0]["status"] == "submitted_to_sumsub_successfully"
    assert response.details[1]["status"] == "failed"
    assert response.details[1]["error"] == error_detail

    assert mock_make_sumsub_request.call_count == len(sample_doc_items)
    assert mock_db_session.add.call_count == len(sample_doc_items) # KYCDocuments still created locally
    mock_db_session.commit.assert_called_once() # Commit should still be called


@pytest.mark.asyncio
@mock.patch("app.services.kyc.KYCVerification.get_by_applicant_id", new_callable=mock.AsyncMock)
async def test_submit_documents_kyc_verification_not_found(
    mock_get_kyc_verification: mock.AsyncMock,
    mock_db_session: mock.MagicMock,
    mock_current_user: User,
    sample_doc_items: List[DocumentItemByUrl]
):
    """Test when KYCVerification record is not found for the applicant_id/user."""
    applicant_id = "test_applicant_id_not_found"
    mock_get_kyc_verification.return_value = None # Simulate KYC record not found

    request_payload = SubmitDocumentsByUrlRequest(applicant_id=applicant_id, documents=sample_doc_items)

    with pytest.raises(HTTPException) as exc_info:
        await submit_documents_by_url(request_payload, mock_db_session, mock_current_user)

    assert exc_info.value.status_code == status.HTTP_403_FORBIDDEN
    assert "Applicant ID does not match the current user or is invalid" in exc_info.value.detail


@pytest.mark.asyncio
@mock.patch("app.services.kyc.KYCVerification.get_by_applicant_id", new_callable=mock.AsyncMock)
@mock.patch("app.services.kyc.make_sumsub_request", new_callable=mock.AsyncMock)
@mock.patch("app.services.kyc.uuid.uuid4")
async def test_submit_documents_db_commit_failure(
    mock_uuid4: mock.MagicMock,
    mock_make_sumsub_request: mock.AsyncMock,
    mock_get_kyc_verification: mock.AsyncMock,
    mock_db_session: mock.MagicMock,
    mock_current_user: User,
    sample_doc_items: List[DocumentItemByUrl]
):
    """Test scenario where database commit fails after SumSub submissions."""
    applicant_id = "test_applicant_id_db_fail"
    mock_uuid4.side_effect = [f"uuid_doc_{i}" for i in range(len(sample_doc_items))]

    mock_kyc_verification_record = mock.MagicMock(spec=KYCVerification)
    mock_kyc_verification_record.user_id = mock_current_user.id
    mock_get_kyc_verification.return_value = mock_kyc_verification_record

    mock_make_sumsub_request.return_value = {"status": "ok"} # All SumSub calls succeed

    # Simulate DB commit failure
    # Note: SQLAlchemy errors are specific, e.g. from sqlalchemy.exc
    # For a unit test, a generic Exception can simulate the failure.
    mock_db_session.commit.side_effect = Exception("Simulated DB commit error")

    request_payload = SubmitDocumentsByUrlRequest(applicant_id=applicant_id, documents=sample_doc_items)
    response = await submit_documents_by_url(request_payload, mock_db_session, mock_current_user)

    assert response.success is False
    assert "Failed to save document submission status to database" in response.message
    for detail in response.details:
        # If SumSub call was successful, status should be updated to reflect DB commit failure
        assert detail["status"] == "failed_db_commit"
        assert "Database commit failed" in detail["error"]

    assert mock_db_session.add.call_count == len(sample_doc_items)
    mock_db_session.commit.assert_called_once()
    mock_db_session.rollback.assert_called_once() # Ensure rollback was called on commit failure
