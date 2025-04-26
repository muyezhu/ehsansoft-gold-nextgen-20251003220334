import { auth0 } from '@/lib/auth0';
import { NextRequest } from 'next/server';
import type { NextApiRequest, NextApiResponse } from 'next';
import type { Session } from '@auth0/nextjs-auth0';

export const GET = auth0.handleAuth();

// Support POST requests for CSRF protection
export const POST = auth0.handleAuth(); 