import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';

// Type definitions for profile updates
interface ProfileUpdateData {
  name: string;
  username: string;
  bio?: string | null;
  phoneNumber?: string | null;
  website?: string | null;
  location?: string | null;
}

/**
 * GET /api/user/profile
 * Retrieves the current user's profile information
 */
export async function GET(request: NextRequest) {
  try {
    // Check authentication
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    // Create Supabase client
    const supabase = createRouteHandlerClient({ cookies() });
    
    // Get user profile from database
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('name, email, username, bio, phone_number, website, location, avatar_url')
      .eq('id', session.user.id)
      .single();

    if (error) {
      console.error('Error fetching profile:', error);
      return NextResponse.json(
        { error: 'User profile not found' },
        { status: 404 }
      );
    }

    // Map database field names to camelCase for frontend
    return NextResponse.json({
      name: profile.name,
      email: profile.email,
      username: profile.username,
      bio: profile.bio,
      phoneNumber: profile.phone_number,
      website: profile.website,
      location: profile.location,
      avatarUrl: profile.avatar_url,
    });
  } catch (error) {
    console.error('Error fetching profile:', error);
    return NextResponse.json(
      { error: 'Failed to fetch profile' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/user/profile
 * Updates the current user's profile information
 */
export async function PUT(request: NextRequest) {
  try {
    // Check authentication
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    // Parse request body
    const body = await request.json();
    
    // Validate required fields
    if (!body.name || typeof body.name !== 'string' || body.name.length < 2) {
      return NextResponse.json(
        { error: 'Name must be at least 2 characters' },
        { status: 400 }
      );
    }
    
    if (!body.username || typeof body.username !== 'string' || body.username.length < 3) {
      return NextResponse.json(
        { error: 'Username must be at least 3 characters' },
        { status: 400 }
      );
    }
    
    // Create Supabase client
    const supabase = createRouteHandlerClient({ cookies() });
    
    // Check if username is taken by another user
    if (body.username) {
      const { data: existingUser, error } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', body.username)
        .neq('id', session.user.id)
        .maybeSingle();
      
      if (existingUser) {
        return NextResponse.json(
          { error: 'Username is already taken' },
          { status: 400 }
        );
      }
    }
    
    // Prepare data for update
    const updateData = {
      name: body.name,
      username: body.username,
      bio: body.bio || null,
      phone_number: body.phoneNumber || null,
      website: body.website || null,
      location: body.location || null,
      updated_at: new Date().toISOString(),
    };
    
    // Update user profile
    const { data, error } = await supabase
      .from('profiles')
      .update(updateData)
      .eq('id', session.user.id)
      .select('name, email, username, bio, phone_number, website, location, avatar_url')
      .single();
    
    if (error) {
      console.error('Error updating profile:', error);
      return NextResponse.json(
        { error: 'Failed to update profile' },
        { status: 500 }
      );
    }
    
    // Map database field names to camelCase for frontend
    return NextResponse.json({
      name: data.name,
      email: data.email,
      username: data.username,
      bio: data.bio,
      phoneNumber: data.phone_number,
      website: data.website,
      location: data.location,
      avatarUrl: data.avatar_url,
    });
  } catch (error) {
    console.error('Error updating profile:', error);
    return NextResponse.json(
      { error: 'Failed to update profile' },
      { status: 500 }
    );
  }
} 