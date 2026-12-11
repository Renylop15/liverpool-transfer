import { createClient } from '@supabase/supabase-js';

export const supabaseUrl = 'https://chyuacdnyaduqnawsoii.supabase.co';
export const supabaseKey = 'sb_publishable_j34PDqBJtmzklQqnP6kL4A_AxNnerKR';

export const supabase = createClient(supabaseUrl, supabaseKey);
