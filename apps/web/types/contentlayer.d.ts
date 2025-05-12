declare module 'contentlayer/generated' {
  export interface DocumentTypes {
    FAQ: FAQ;
  }

  export interface FAQ {
    _id: string;
    _raw: {
      sourceFilePath: string;
      sourceFileName: string;
      sourceFileDir: string;
      contentType: string;
      flattenedPath: string;
    };
    type: 'FAQ';
    title: string;
    category: string;
    tags: string[];
    excerpt?: string;
    published: boolean;
    sortOrder: number;
    updatedAt?: string;
    slug: string;
    url: string;
    body: {
      raw: string;
      code: string;
    };
  }

  export const allFAQs: FAQ[];
} 