import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { Database } from './database.types';

export const createClient = () => 
  createClientComponentClient<Database>();

// For direct use without creating a new instance each time
export const supabase = createClientComponentClient<Database>(); 