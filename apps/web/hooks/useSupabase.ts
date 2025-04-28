import { useState, useEffect } from "react";
import { User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase/client";

export function useSupabase() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    // Get current user and listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
        setLoading(false);
      }
    );
    
    // Get initial user
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });
    
    return () => {
      subscription.unsubscribe();
    };
  }, []);
  
  // Helper functions for common operations
  const getWallet = async () => {
    if (!user?.id) throw new Error('User not authenticated');
    
    const { data, error } = await supabase
      .from('wallets')
      .select('*')
      .eq('user_id', user.id)
      .single();
      
    if (error) throw error;
    return data;
  };
  
  const getTransactions = async (options = {}) => {
    if (!user?.id) throw new Error('User not authenticated');
    
    const { type, limit = 10, offset = 0 } = options as any;
    
    let query = supabase
      .from('transactions')
      .select(`
        *,
        deposits(*),
        withdrawals(*, bank_accounts(*)),
        gold_deliveries(*)
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(limit)
      .range(offset, offset + limit - 1);
      
    if (type) {
      query = query.eq('type', type);
    }
    
    const { data, error } = await query;
    if (error) throw error;
    return data;
  };
  
  const getBankAccounts = async () => {
    if (!user?.id) throw new Error('User not authenticated');
    
    const { data, error } = await supabase
      .from('bank_accounts')
      .select('*')
      .eq('user_id', user.id);
      
    if (error) throw error;
    return data;
  };
  
  const getCurrentGoldPrice = async () => {
    const { data, error } = await supabase
      .from('gold_prices')
      .select('price')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
      
    if (error) throw error;
    return data.price;
  };
  
  // File upload helper
  const uploadFile = async (file: File) => {
    if (!user) throw new Error('User not authenticated');
    
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to upload file');
    }
    
    return await response.json();
  };
  
  return {
    user,
    loading,
    supabase,
    getWallet,
    getTransactions,
    getBankAccounts,
    getCurrentGoldPrice,
    uploadFile
  };
} 