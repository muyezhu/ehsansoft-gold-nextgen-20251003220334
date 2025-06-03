import asyncio
import logging
import mimetypes

import boto3
from botocore.exceptions import ClientError

# Configure logging
logger = logging.getLogger(__name__)


async def upload_to_s3(
    file_content: bytes,
    filename: str,
    bucket_name: str,
    object_key: str,
    aws_access_key_id: str,
    aws_secret_access_key: str,
    aws_region: str,
) -> str:
    """
    Uploads a file to an S3 bucket.

    Args:
        file_content: The byte content of the file.
        filename: The name of the file, used to infer content type.
        bucket_name: The S3 bucket name.
        object_key: The key (path) for the object in the S3 bucket.
        aws_access_key_id: AWS access key ID.
        aws_secret_access_key: AWS secret access key.
        aws_region: AWS region for the S3 bucket.

    Returns:
        The S3 object URL upon successful upload.

    Raises:
        Exception: If the upload fails.
    """
    try:
        # Initialize S3 client
        # Note: boto3 client calls are blocking. To make this truly async,
        # we'd need to use a library like aioboto3 or run in a thread pool.
        # For simplicity in this context, we'll use asyncio.to_thread if available (Python 3.9+)
        # or acknowledge it's blocking if not.
        # Since the environment might not be Python 3.9+ for asyncio.to_thread,
        # we will proceed with the direct boto3 call, understanding it's blocking.
        s3_client = boto3.client(
            "s3",
            aws_access_key_id=aws_access_key_id,
            aws_secret_access_key=aws_secret_access_key,
            region_name=aws_region,
        )

        # Infer content type
        content_type, _ = mimetypes.guess_type(filename)
        if content_type is None:
            content_type = "application/octet-stream"

        # Upload the file
        # The actual upload operation
        def _upload_file():
            s3_client.put_object(
                Bucket=bucket_name,
                Key=object_key,
                Body=file_content,
                ContentType=content_type,
            )

        # Run the blocking S3 upload in a separate thread
        loop = asyncio.get_event_loop()
        await loop.run_in_executor(None, _upload_file)


        # Construct the S3 object URL
        s3_url = f"https://{bucket_name}.s3.{aws_region}.amazonaws.com/{object_key}"
        logger.info(f"Successfully uploaded {filename} to {s3_url}")
        return s3_url

    except ClientError as e:
        logger.error(f"S3 upload failed for {filename}: {e}")
        raise Exception(f"S3 upload failed: {e}")
    except Exception as e:
        logger.error(f"An unexpected error occurred during S3 upload for {filename}: {e}")
        raise Exception(f"An unexpected error occurred during S3 upload: {e}")

if __name__ == '__main__':
    # Example usage (requires AWS credentials and bucket to be configured)
    # This is a placeholder for testing and might require async setup to run.
    async def main():
        try:
            # Replace with your actual test data and credentials
            test_content = b"Hello, S3!"
            test_filename = "test.txt"
            test_bucket_name = "your-s3-bucket-name" # Replace
            test_object_key = f"test-uploads/{test_filename}"
            # Ensure these are set in your environment or replace them directly for testing ONLY
            # It's better to use environment variables for credentials
            test_aws_access_key_id = "YOUR_AWS_ACCESS_KEY_ID"
            test_aws_secret_access_key = "YOUR_AWS_SECRET_ACCESS_KEY"
            test_aws_region = "us-east-1" # Replace with your bucket's region

            # Check if credentials and bucket name are placeholders
            if any(val.startswith("YOUR_") or val == "your-s3-bucket-name" for val in [test_bucket_name, test_aws_access_key_id, test_aws_secret_access_key]):
                print("Placeholder values detected. Skipping S3 upload example to prevent errors.")
                print("Please configure actual AWS credentials and bucket name to test S3 uploader.")
                return

            print(f"Attempting to upload {test_filename} to S3 bucket {test_bucket_name} in region {test_aws_region}...")

            s3_url = await upload_to_s3(
                file_content=test_content,
                filename=test_filename,
                bucket_name=test_bucket_name,
                object_key=test_object_key,
                aws_access_key_id=test_aws_access_key_id,
                aws_secret_access_key=test_aws_secret_access_key,
                aws_region=test_aws_region,
            )
            print(f"File uploaded successfully. URL: {s3_url}")
        except Exception as e:
            print(f"Upload failed: {e}")

    # To run this example, you would typically use:
    # import asyncio
    # asyncio.run(main())
    # However, running this directly might require specific AWS setup.
    # The main guard is for illustration and direct testing if needed.
    pass
