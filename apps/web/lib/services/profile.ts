import { getAuthToken } from '@/lib/utils';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export interface UserProfile {
  id: string;
  name: string;
  title: string;
  email: string;
  phone: string;
  website: string;
  location: string;
  summary: string;
  profileImage: string;
  coverImage: string;
  socialLinks: {
    platform: string;
    url: string;
  }[];
  experience: {
    title: string;
    company: string;
    location: string;
    startDate: string;
    endDate: string;
    description: string;
  }[];
  education: {
    degree: string;
    institution: string;
    location: string;
    startDate: string;
    endDate: string;
    description: string;
  }[];
  certifications: {
    title: string;
    issuer: string;
    date: string;
    description: string;
  }[];
  skills: {
    name: string;
    level: number;
  }[];
  languages: {
    name: string;
    level: string;
  }[];
  accomplishments: string[];
  tradingStats: {
    totalTrades: number;
    successRate: number;
    averageReturn: number;
    bestTrade: number;
    worstTrade: number;
    avgHoldingPeriod: string;
  };
  publications: {
    title: string;
    publisher: string;
    date: string;
    url: string;
  }[];
}

// User profile from backend API
export interface UserProfileResponse {
  id: string;
  basic_info: {
    email?: string;
    phone?: string;
    short_name?: string;
    full_name?: string;
    avatar_url?: string;
  };
  additional_info?: {
    education?: string;
    job_title?: string;
    company?: string;
    birthdate?: string;
    emergency_contact?: string;
    gender?: string;
  };
  preferences?: {
    language: string;
    theme: string;
    currency: string;
    gold_unit: string;
    notifications: {
      email: boolean;
      push: boolean;
      sms: boolean;
      price_alerts: boolean;
      marketing: boolean;
      security: boolean;
    };
    display: {
      chart_default_range: string;
      show_portfolio_value: boolean;
      decimal_places: number;
    };
  };
  created_at?: string;
  updated_at?: string;
}

export class ProfileService {
  /**
   * Get user profile data
   */
  static async getUserProfile(): Promise<UserProfile> {
    try {
      const token = await getAuthToken();
      const response = await fetch(`${API_URL}/api/v1/users/me/profile`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch profile: ${response.status} ${response.statusText}`);
      }

      const profileData: UserProfileResponse = await response.json();
      
      // Transform the API response to match the UserProfile interface
      return transformProfileData(profileData);
    } catch (error) {
      console.error('Error fetching user profile:', error);
      throw error;
    }
  }

  /**
   * Update user profile data
   */
  static async updateUserProfile(profileData: Partial<UserProfile>): Promise<UserProfile> {
    try {
      const token = await getAuthToken();
      
      // Transform UserProfile to match API expectations
      const apiProfileData = transformProfileToApiFormat(profileData);
      
      const response = await fetch(`${API_URL}/api/v1/users/me/profile`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(apiProfileData)
      });

      if (!response.ok) {
        throw new Error(`Failed to update profile: ${response.status} ${response.statusText}`);
      }

      const updatedProfile: UserProfileResponse = await response.json();
      return transformProfileData(updatedProfile);
    } catch (error) {
      console.error('Error updating user profile:', error);
      throw error;
    }
  }

  /**
   * Generate a PDF resume
   */
  static async generateResumePdf(): Promise<Blob> {
    try {
      const token = await getAuthToken();
      const response = await fetch(`${API_URL}/api/v1/users/me/resume/pdf`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to generate PDF: ${response.status} ${response.statusText}`);
      }

      return await response.blob();
    } catch (error) {
      console.error('Error generating resume PDF:', error);
      throw error;
    }
  }
  
  /**
   * Get user resume data
   */
  static async getUserResume(): Promise<UserProfile> {
    try {
      const token = await getAuthToken();
      const response = await fetch(`${API_URL}/api/v1/users/me/resume`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch resume: ${response.status} ${response.statusText}`);
      }

      const resumeData = await response.json();
      return resumeData;
    } catch (error) {
      console.error('Error fetching user resume:', error);
      // If resume endpoint fails, try getting the profile data
      return this.getUserProfile();
    }
  }
  
  /**
   * Update user resume data
   */
  static async updateUserResume(resumeData: Partial<UserProfile>): Promise<UserProfile> {
    try {
      const token = await getAuthToken();
      const response = await fetch(`${API_URL}/api/v1/users/me/resume`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(resumeData)
      });

      if (!response.ok) {
        throw new Error(`Failed to update resume: ${response.status} ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error updating user resume:', error);
      throw error;
    }
  }
}

// Helper function to transform API profile data to UserProfile format
function transformProfileData(profileData: UserProfileResponse): UserProfile {
  return {
    id: profileData.id,
    name: profileData.basic_info.full_name || profileData.basic_info.short_name || '',
    title: profileData.additional_info?.job_title || '',
    email: profileData.basic_info.email || '',
    phone: profileData.basic_info.phone || '',
    website: '',  // Not provided in the API
    location: '',  // Not provided in the API
    summary: '',  // Not provided in the API
    profileImage: profileData.basic_info.avatar_url || '/images/avatar.jpg',
    coverImage: '/images/cover.jpg',  // Not provided in the API
    socialLinks: [],  // Not provided in the API
    experience: [],   // Not provided in the API
    education: [],    // Not provided in the API
    certifications: [],  // Not provided in the API
    skills: [],       // Not provided in the API
    languages: [],    // Not provided in the API
    accomplishments: [],  // Not provided in the API
    tradingStats: {
      totalTrades: 0,
      successRate: 0,
      averageReturn: 0,
      bestTrade: 0,
      worstTrade: 0,
      avgHoldingPeriod: ''
    },
    publications: []  // Not provided in the API
  };
}

// Helper function to transform UserProfile to API format
function transformProfileToApiFormat(profileData: Partial<UserProfile>): any {
  const apiData: any = {};
  
  if (profileData.name || profileData.email || profileData.phone || profileData.profileImage) {
    apiData.basic_info = {};
    if (profileData.name) apiData.basic_info.full_name = profileData.name;
    if (profileData.email) apiData.basic_info.email = profileData.email;
    if (profileData.phone) apiData.basic_info.phone = profileData.phone;
    if (profileData.profileImage) apiData.basic_info.avatar_url = profileData.profileImage;
  }
  
  if (profileData.title) {
    apiData.additional_info = apiData.additional_info || {};
    apiData.additional_info.job_title = profileData.title;
  }
  
  return apiData;
} 