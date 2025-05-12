import { DocumentStatus } from './documentWorkflow';

// Standard document types for KYC
export enum DocumentType {
  PASSPORT = 'passport',
  ID_CARD = 'id_card',
  DRIVERS_LICENSE = 'drivers_license',
  RESIDENCE_PERMIT = 'residence_permit',
  PROOF_OF_ADDRESS = 'proof_of_address',
  BANK_STATEMENT = 'bank_statement',
  UTILITY_BILL = 'utility_bill',
  SELFIE = 'selfie',
  OTHER = 'other',
}

// Document format types
export enum DocumentFormat {
  JPEG = 'image/jpeg',
  PNG = 'image/png',
  PDF = 'application/pdf',
  TIFF = 'image/tiff',
}

// Document classification result
export interface ClassificationResult {
  documentType: DocumentType;
  confidence: number; // 0-1 score of confidence in classification
  detectedFields: DetectedField[];
  metadata: Record<string, any>;
  validationErrors: string[];
}

// Fields that can be extracted from documents
export interface DetectedField {
  type: 'name' | 'date_of_birth' | 'expiry_date' | 'document_number' | 'address' | 'photo' | 'signature' | 'other';
  value: string;
  confidence: number;
  boundingBox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

// Template definition for document matching
export interface DocumentTemplate {
  documentType: DocumentType;
  name: string;
  description: string;
  format: DocumentFormat[];
  expectedFields: string[];
  aspectRatio?: number;
  patterns: RegExp[];
  keywordPatterns: string[];
  sampleImageUrls: string[];
}

/**
 * Service for document classification and validation
 */
export class DocumentClassificationService {
  private templates: DocumentTemplate[] = [];

  constructor() {
    this.initializeTemplates();
  }

  /**
   * Initialize document templates
   */
  private initializeTemplates() {
    // Passport template
    this.templates.push({
      documentType: DocumentType.PASSPORT,
      name: 'Passport',
      description: 'International passport document',
      format: [DocumentFormat.JPEG, DocumentFormat.PNG, DocumentFormat.PDF],
      expectedFields: ['name', 'date_of_birth', 'expiry_date', 'document_number', 'photo'],
      aspectRatio: 1.4, // Standard passport ratio
      patterns: [
        /passport/i,
        /\b[A-Z]{1,2}[0-9]{6,9}\b/, // Common passport number format
      ],
      keywordPatterns: [
        'passport', 'nationality', 'surname', 'given names', 'date of issue', 'date of expiry'
      ],
      sampleImageUrls: [
        '/samples/passport_template_1.jpg',
        '/samples/passport_template_2.jpg',
      ]
    });

    // ID Card template
    this.templates.push({
      documentType: DocumentType.ID_CARD,
      name: 'National ID Card',
      description: 'Government-issued identification card',
      format: [DocumentFormat.JPEG, DocumentFormat.PNG, DocumentFormat.PDF],
      expectedFields: ['name', 'date_of_birth', 'expiry_date', 'document_number', 'photo'],
      aspectRatio: 1.58, // Standard ID card ratio
      patterns: [
        /identification card/i,
        /\b\d{9}\b/, // Common ID number format (9 digits)
      ],
      keywordPatterns: [
        'identity card', 'identification', 'id card', 'national'
      ],
      sampleImageUrls: [
        '/samples/id_card_template_1.jpg',
        '/samples/id_card_template_2.jpg',
      ]
    });

    // Driver's License template
    this.templates.push({
      documentType: DocumentType.DRIVERS_LICENSE,
      name: 'Driver\'s License',
      description: 'Government-issued driver\'s license',
      format: [DocumentFormat.JPEG, DocumentFormat.PNG, DocumentFormat.PDF],
      expectedFields: ['name', 'date_of_birth', 'expiry_date', 'document_number', 'photo'],
      aspectRatio: 1.58, // Standard license card ratio
      patterns: [
        /driver'?s license/i,
        /\b[A-Z]{1,2}-\d{3}-\d{3}-\d{2}\b/, // Common driver's license format
      ],
      keywordPatterns: [
        'driver', 'license', 'driving', 'class', 'vehicle'
      ],
      sampleImageUrls: [
        '/samples/drivers_license_template_1.jpg',
        '/samples/drivers_license_template_2.jpg',
      ]
    });

    // Proof of Address template
    this.templates.push({
      documentType: DocumentType.PROOF_OF_ADDRESS,
      name: 'Proof of Address',
      description: 'Document showing current residential address',
      format: [DocumentFormat.JPEG, DocumentFormat.PNG, DocumentFormat.PDF],
      expectedFields: ['name', 'address'],
      patterns: [
        /\d+ [A-Za-z]+ (Street|Avenue|Road|Lane|Drive|Boulevard|Court)/i,
        /\b[A-Z]{1,2}[0-9][A-Z0-9]? [0-9][A-Z]{2}\b/, // UK Postcode format
        /\b\d{5}(-\d{4})?\b/, // US Zip code format
      ],
      keywordPatterns: [
        'address', 'residence', 'statement', 'bill'
      ],
      sampleImageUrls: [
        '/samples/proof_of_address_template_1.jpg',
      ]
    });
  }

  /**
   * Classify a document based on its content and format
   * @param fileUrl URL of the document file
   * @param fileType MIME type of the document
   * @param fileSize Size of the document in bytes
   * @param ocrText Optional OCR-extracted text from the document
   */
  async classifyDocument(
    fileUrl: string,
    fileType: string,
    fileSize: number,
    ocrText?: string
  ): Promise<ClassificationResult> {
    // In a real implementation, this would:
    // 1. Process the image through OCR if text not provided
    // 2. Extract features from the image
    // 3. Compare against known templates
    // 4. Use machine learning models to classify the document
    // 5. Extract relevant fields like name, DOB, document number, etc.

    // For this demo implementation, we'll use a simplified approach
    // based on keywords and patterns in the OCR text
    
    // Mock OCR text if not provided
    const text = ocrText || await this.mockOcrExtraction(fileUrl);
    
    // Calculate matches for each template
    const matchResults = this.templates.map(template => {
      // Check file format compatibility
      const formatMatch = template.format.some(format => format === fileType);
      if (!formatMatch) return { template, score: 0 };
      
      // Calculate pattern matches
      let patternMatches = 0;
      template.patterns.forEach(pattern => {
        if (pattern.test(text)) {
          patternMatches++;
        }
      });
      
      // Calculate keyword matches
      let keywordMatches = 0;
      template.keywordPatterns.forEach(keyword => {
        if (text.toLowerCase().includes(keyword.toLowerCase())) {
          keywordMatches++;
        }
      });
      
      // Calculate overall match score (simplified)
      const score = (
        (patternMatches / Math.max(1, template.patterns.length)) * 0.6 +
        (keywordMatches / Math.max(1, template.keywordPatterns.length)) * 0.4
      );
      
      return { template, score };
    });
    
    // Get best match
    const bestMatch = matchResults.sort((a, b) => b.score - a.score)[0];
    
    // Extract detected fields
    const detectedFields = await this.extractFields(text, bestMatch.template);
    
    // Validate the document
    const validationErrors = this.validateDocument(detectedFields, bestMatch.template);
    
    // Return classification result
    return {
      documentType: bestMatch.score > 0.3 ? bestMatch.template.documentType : DocumentType.OTHER,
      confidence: bestMatch.score,
      detectedFields,
      metadata: {
        fileType,
        fileSize,
        processingTime: new Date().toISOString(),
      },
      validationErrors,
    };
  }

  /**
   * Mock OCR text extraction (in real implementation, this would call an OCR service)
   */
  private async mockOcrExtraction(fileUrl: string): Promise<string> {
    // For demonstration purposes, return mock text based on URL hints
    if (fileUrl.includes('passport')) {
      return "PASSPORT\nSurname: SMITH\nGiven names: JOHN JAMES\nNationality: UNITED KINGDOM\nDate of birth: 15 JAN 1985\nDate of issue: 10 JUN 2018\nDate of expiry: 10 JUN 2028\nPassport number: GB123456789";
    } else if (fileUrl.includes('license')) {
      return "DRIVER'S LICENSE\nSMITH, JOHN J\nDOB: 01/15/1985\nIssue date: 06/10/2018\nExpiry date: 06/10/2023\nLicense number: DL-123-456-78\nAddress: 123 Main Street, London, UK";
    } else if (fileUrl.includes('id_card')) {
      return "NATIONAL IDENTITY CARD\nName: SMITH, JOHN\nDate of birth: 15.01.1985\nDocument number: ID123456789\nDate of expiry: 15.01.2025";
    } else if (fileUrl.includes('address') || fileUrl.includes('utility')) {
      return "UTILITY BILL\nCustomer: John Smith\nAccount number: 1234567890\nBilling date: 15/04/2023\nStatement period: 15/03/2023 - 14/04/2023\nAddress: 123 Main Street, Apt 4B, London, W1J 7NT, UK";
    } else {
      return "Document content indeterminate";
    }
  }

  /**
   * Extract fields from OCR text based on the matching template
   */
  private async extractFields(ocrText: string, template: DocumentTemplate): Promise<DetectedField[]> {
    const fields: DetectedField[] = [];
    
    // In a real implementation, this would use NLP and regex to extract structured data
    // Here we'll simulate it with some hard-coded patterns

    // Extract name
    const nameMatch = ocrText.match(/(?:name|surname):\s*([A-Za-z\s,]+)/i) || ocrText.match(/([A-Z]+),\s*([A-Z\s]+)/);
    if (nameMatch) {
      fields.push({
        type: 'name',
        value: nameMatch[1].trim(),
        confidence: 0.85,
      });
    }
    
    // Extract date of birth
    const dobMatch = ocrText.match(/(?:birth|dob|born):\s*([\d\.\/\-]+\s*(?:JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)?\s*\d{4})/i);
    if (dobMatch) {
      fields.push({
        type: 'date_of_birth',
        value: dobMatch[1].trim(),
        confidence: 0.9,
      });
    }
    
    // Extract expiry date
    const expiryMatch = ocrText.match(/(?:expiry|expiration|expires):\s*([\d\.\/\-]+\s*(?:JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)?\s*\d{4})/i);
    if (expiryMatch) {
      fields.push({
        type: 'expiry_date',
        value: expiryMatch[1].trim(),
        confidence: 0.9,
      });
    }
    
    // Extract document number
    const numberMatch = ocrText.match(/(?:number|#|no\.|passport|license|id):\s*([A-Z0-9\-]+)/i);
    if (numberMatch) {
      fields.push({
        type: 'document_number',
        value: numberMatch[1].trim(),
        confidence: 0.85,
      });
    }
    
    // Extract address
    const addressMatch = ocrText.match(/(?:address|residence):\s*(.+?)(?:\n|$)/i);
    if (addressMatch) {
      fields.push({
        type: 'address',
        value: addressMatch[1].trim(),
        confidence: 0.8,
      });
    }
    
    return fields;
  }

  /**
   * Validate extracted fields against the template requirements
   */
  private validateDocument(fields: DetectedField[], template: DocumentTemplate): string[] {
    const errors: string[] = [];
    
    // Check for missing required fields
    template.expectedFields.forEach(expectedField => {
      const found = fields.some(field => field.type === expectedField);
      if (!found) {
        errors.push(`Missing required field: ${expectedField}`);
      }
    });
    
    // Check for field validation errors
    fields.forEach(field => {
      // Example validation rules
      if (field.type === 'date_of_birth') {
        const date = new Date(field.value);
        if (isNaN(date.getTime())) {
          errors.push('Invalid date of birth format');
        } else if (date > new Date()) {
          errors.push('Date of birth cannot be in the future');
        }
      }
      
      if (field.type === 'expiry_date') {
        const date = new Date(field.value);
        if (isNaN(date.getTime())) {
          errors.push('Invalid expiry date format');
        }
      }
    });
    
    return errors;
  }

  /**
   * Get the list of supported document templates
   */
  getDocumentTemplates(): Omit<DocumentTemplate, 'patterns'>[] {
    // Return templates without the internal pattern data
    return this.templates.map(({ patterns, ...template }) => template);
  }

  /**
   * Check if a document is expired based on its expiry date
   */
  isDocumentExpired(expiryDateString: string): boolean {
    try {
      const expiryDate = new Date(expiryDateString);
      const today = new Date();
      return expiryDate < today;
    } catch (error) {
      // If date parsing fails, consider document potentially expired
      return true;
    }
  }
} 