'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { FiUpload, FiCamera, FiInfo, FiCheckCircle, FiArrowLeft } from 'react-icons/fi';

// Metadata for the page
export const metadata: Metadata = {
  title: 'KYC Document Upload',
  description: 'Upload your identification documents for KYC verification',
};

// List of supported document types
const DOCUMENT_TYPES = [
  { value: 'ID_CARD', label: 'National ID Card' },
  { value: 'PASSPORT', label: 'Passport' },
  { value: 'DRIVER_LICENSE', label: 'Driver\'s License' },
];

export default function KYCUploadPage() {
  const router = useRouter();
  const [documentType, setDocumentType] = useState('');
  const [documentFront, setDocumentFront] = useState<File | null>(null);
  const [documentBack, setDocumentBack] = useState<File | null>(null);
  const [selfie, setSelfie] = useState<File | null>(null);
  const [documentFrontPreview, setDocumentFrontPreview] = useState<string | null>(null);
  const [documentBackPreview, setDocumentBackPreview] = useState<string | null>(null);
  const [selfiePreview, setSelfiePreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Create image preview when file is selected
  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    setFile: (file: File | null) => void,
    setPreview: (preview: string | null) => void
  ) => {
    const files = e.target.files;
    
    if (!files || files.length === 0) {
      setFile(null);
      setPreview(null);
      return;
    }
    
    const file = files[0];
    
    // Check file type
    if (!file.type.startsWith('image/')) {
      setError('Only image files are allowed (JPEG, PNG)');
      return;
    }
    
    // Check file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      setError('File size must be less than 5MB');
      return;
    }
    
    setFile(file);
    
    // Create preview
    const reader = new FileReader();
    reader.onload = () => {
      setPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
    
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    
    // Validate form
    if (!documentType) {
      setError('Please select a document type');
      return;
    }
    
    if (!documentFront) {
      setError('Please upload the front of your document');
      return;
    }
    
    // Document back is required for ID cards and driver's licenses
    if ((documentType === 'ID_CARD' || documentType === 'DRIVER_LICENSE') && !documentBack) {
      setError('Please upload the back of your document');
      return;
    }
    
    if (!selfie) {
      setError('Please upload a selfie with your document');
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      // Create form data
      const formData = new FormData();
      formData.append('documentType', documentType);
      formData.append('documentFront', documentFront);
      if (documentBack) {
        formData.append('documentBack', documentBack);
      }
      formData.append('selfie', selfie);
      
      // Submit form data
      const response = await fetch('/api/user/kyc/upload', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to upload documents');
      }
      
      // Success
      setSuccess(true);
      
      // Redirect to dashboard after 2 seconds
      setTimeout(() => {
        router.push('/dashboard');
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
      console.error('Error uploading KYC documents:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="bg-white shadow rounded-lg p-6 text-center">
          <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
            <FiCheckCircle className="h-6 w-6 text-green-600" />
          </div>
          <h2 className="text-lg font-medium text-gray-900 mb-2">Documents Submitted Successfully</h2>
          <p className="text-sm text-gray-500 mb-4">
            Your verification documents have been submitted and are now being reviewed. You will be notified once the verification process is complete.
          </p>
          <Link
            href="/dashboard"
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <Link
        href="/dashboard"
        className="inline-flex items-center text-sm text-indigo-600 hover:text-indigo-500 mb-6"
      >
        <FiArrowLeft className="mr-1" /> Back to Dashboard
      </Link>
      
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="px-4 py-5 bg-gray-50 border-b border-gray-200 sm:px-6">
          <h1 className="text-lg font-medium text-gray-900">Identity Verification</h1>
          <p className="mt-1 text-sm text-gray-500">
            Upload your identification documents to verify your identity
          </p>
        </div>
        
        <div className="p-6">
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}
          
          <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6">
            <div className="flex">
              <div className="flex-shrink-0">
                <FiInfo className="h-5 w-5 text-yellow-400" />
              </div>
              <div className="ml-3">
                <p className="text-sm text-yellow-700">
                  Please ensure that your document is valid, clearly visible, and all information is legible. For your selfie, please hold your ID next to your face.
                </p>
              </div>
            </div>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Document Type Selection */}
            <div>
              <label htmlFor="documentType" className="block text-sm font-medium text-gray-700 mb-1">
                Document Type <span className="text-red-500">*</span>
              </label>
              <select
                id="documentType"
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value)}
                className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                required
              >
                <option value="">Select Document Type</option>
                {DOCUMENT_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>
            
            {/* Document Front Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Document Front <span className="text-red-500">*</span>
              </label>
              <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
                {documentFrontPreview ? (
                  <div className="space-y-2 text-center">
                    <div className="relative h-48 w-full overflow-hidden">
                      <Image
                        src={documentFrontPreview}
                        alt="Document Front Preview"
                        className="mx-auto object-contain h-full w-full"
                        width={300}
                        height={200}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setDocumentFront(null);
                        setDocumentFrontPreview(null);
                      }}
                      className="text-sm text-red-600 hover:text-red-500"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1 text-center">
                    <FiUpload className="mx-auto h-12 w-12 text-gray-400" />
                    <div className="flex text-sm text-gray-600">
                      <label
                        htmlFor="documentFront"
                        className="relative cursor-pointer bg-white rounded-md font-medium text-indigo-600 hover:text-indigo-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-indigo-500"
                      >
                        <span>Upload a file</span>
                        <input
                          id="documentFront"
                          name="documentFront"
                          type="file"
                          className="sr-only"
                          accept="image/*"
                          onChange={(e) => handleFileChange(e, setDocumentFront, setDocumentFrontPreview)}
                        />
                      </label>
                      <p className="pl-1">or drag and drop</p>
                    </div>
                    <p className="text-xs text-gray-500">PNG, JPG, GIF up to 5MB</p>
                  </div>
                )}
              </div>
            </div>
            
            {/* Document Back Upload (conditional based on document type) */}
            {(documentType === 'ID_CARD' || documentType === 'DRIVER_LICENSE') && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Document Back <span className="text-red-500">*</span>
                </label>
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
                  {documentBackPreview ? (
                    <div className="space-y-2 text-center">
                      <div className="relative h-48 w-full overflow-hidden">
                        <Image
                          src={documentBackPreview}
                          alt="Document Back Preview"
                          className="mx-auto object-contain h-full w-full"
                          width={300}
                          height={200}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setDocumentBack(null);
                          setDocumentBackPreview(null);
                        }}
                        className="text-sm text-red-600 hover:text-red-500"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-1 text-center">
                      <FiUpload className="mx-auto h-12 w-12 text-gray-400" />
                      <div className="flex text-sm text-gray-600">
                        <label
                          htmlFor="documentBack"
                          className="relative cursor-pointer bg-white rounded-md font-medium text-indigo-600 hover:text-indigo-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-indigo-500"
                        >
                          <span>Upload a file</span>
                          <input
                            id="documentBack"
                            name="documentBack"
                            type="file"
                            className="sr-only"
                            accept="image/*"
                            onChange={(e) => handleFileChange(e, setDocumentBack, setDocumentBackPreview)}
                          />
                        </label>
                        <p className="pl-1">or drag and drop</p>
                      </div>
                      <p className="text-xs text-gray-500">PNG, JPG, GIF up to 5MB</p>
                    </div>
                  )}
                </div>
              </div>
            )}
            
            {/* Selfie Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Selfie with Document <span className="text-red-500">*</span>
              </label>
              <p className="text-xs text-gray-500 mb-2">
                Hold your document next to your face and take a picture
              </p>
              <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
                {selfiePreview ? (
                  <div className="space-y-2 text-center">
                    <div className="relative h-48 w-full overflow-hidden">
                      <Image
                        src={selfiePreview}
                        alt="Selfie Preview"
                        className="mx-auto object-contain h-full w-full"
                        width={300}
                        height={200}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelfie(null);
                        setSelfiePreview(null);
                      }}
                      className="text-sm text-red-600 hover:text-red-500"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1 text-center">
                    <FiCamera className="mx-auto h-12 w-12 text-gray-400" />
                    <div className="flex text-sm text-gray-600">
                      <label
                        htmlFor="selfie"
                        className="relative cursor-pointer bg-white rounded-md font-medium text-indigo-600 hover:text-indigo-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-indigo-500"
                      >
                        <span>Take a photo</span>
                        <input
                          id="selfie"
                          name="selfie"
                          type="file"
                          className="sr-only"
                          accept="image/*"
                          onChange={(e) => handleFileChange(e, setSelfie, setSelfiePreview)}
                        />
                      </label>
                      <p className="pl-1">or upload</p>
                    </div>
                    <p className="text-xs text-gray-500">PNG, JPG, GIF up to 5MB</p>
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSubmitting}
                className={`
                  inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white
                  ${isSubmitting ? 'bg-indigo-400' : 'bg-indigo-600 hover:bg-indigo-700'}
                  focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500
                `}
              >
                {isSubmitting ? 'Uploading...' : 'Submit Documents'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
} 