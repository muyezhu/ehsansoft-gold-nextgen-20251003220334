import { Metadata } from 'next';
import { KycUploadClient } from './kyc-upload-client';

export const metadata: Metadata = {
  title: 'KYC Document Upload',
  description: 'Upload your identification documents for KYC verification',
};

export default function KYCUploadPage() {
  return <KycUploadClient />;
} 