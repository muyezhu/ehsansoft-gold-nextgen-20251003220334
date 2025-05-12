import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@auth0/nextjs-auth0';
import prisma from '@/lib/prisma';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';

// Initialize S3 client
const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'eu-west-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
  },
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.sub;

    // Parse form data
    const formData = await req.formData();
    const documentType = formData.get('documentType') as string;
    const documentFront = formData.get('documentFront') as File;
    const documentBack = formData.get('documentBack') as File | null;
    const selfie = formData.get('selfie') as File;

    // Validate required fields
    if (!documentType || !documentFront || !selfie) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Validate document type
    if (!['ID_CARD', 'PASSPORT', 'DRIVER_LICENSE'].includes(documentType)) {
      return NextResponse.json(
        { error: 'Invalid document type' },
        { status: 400 }
      );
    }

    // Generate upload paths
    const timestamp = Date.now();
    const documentFrontKey = `kyc/${userId}/${timestamp}-${randomUUID()}-front.${getFileExtension(documentFront.name)}`;
    const documentBackKey = documentBack
      ? `kyc/${userId}/${timestamp}-${randomUUID()}-back.${getFileExtension(documentBack.name)}`
      : null;
    const selfieKey = `kyc/${userId}/${timestamp}-${randomUUID()}-selfie.${getFileExtension(selfie.name)}`;

    // Upload files to S3
    const [documentFrontUrl, documentBackUrl, selfieUrl] = await Promise.all([
      uploadToS3(documentFrontKey, documentFront),
      documentBack ? uploadToS3(documentBackKey as string, documentBack) : Promise.resolve(null),
      uploadToS3(selfieKey, selfie),
    ]);

    // Check if user already has a verification
    const existingVerification = await prisma.kYCVerification.findUnique({
      where: {
        user_id: userId,
      },
    });

    // Create or update verification
    if (existingVerification) {
      // Update existing verification
      const updatedVerification = await prisma.kYCVerification.update({
        where: {
          user_id: userId,
        },
        data: {
          status: 'PENDING',
          document_type: documentType,
          document_front: documentFrontUrl,
          document_back: documentBackUrl,
          selfie: selfieUrl,
          updated_at: new Date(),
          rejection_reason: null,
        },
      });
    } else {
      // Create new verification
      const newVerification = await prisma.kYCVerification.create({
        data: {
          user_id: userId,
          status: 'PENDING',
          document_type: documentType,
          document_front: documentFrontUrl,
          document_back: documentBackUrl,
          selfie: selfieUrl,
          created_at: new Date(),
          updated_at: new Date(),
        },
      });
    }

    return NextResponse.json({
      success: true,
      verification_id: userId,
    });
  } catch (error) {
    console.error('Error uploading KYC documents:', error);
    return NextResponse.json(
      { error: 'Failed to upload KYC documents' },
      { status: 500 }
    );
  }
}

// Helper function to upload file to S3
async function uploadToS3(key: string, file: File): Promise<string> {
  const fileArrayBuffer = await file.arrayBuffer();
  const fileBuffer = Buffer.from(fileArrayBuffer);

  const command = new PutObjectCommand({
    Bucket: process.env.AWS_S3_BUCKET || 'melligold-kyc',
    Key: key,
    Body: fileBuffer,
    ContentType: file.type,
  });

  await s3Client.send(command);
  
  // Return public URL
  return `https://${process.env.AWS_S3_BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;
}

// Helper function to get file extension
function getFileExtension(filename: string): string {
  return filename.split('.').pop()?.toLowerCase() || 'jpg';
} 