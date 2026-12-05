const { createClient } = require("@supabase/supabase-js");

function createSupabaseClient(config, accessToken) {
  const options = {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  };

  if (accessToken) {
    options.global = {
      headers: { Authorization: `Bearer ${accessToken}` },
    };
  }

  return createClient(config.supabaseUrl, config.supabaseAnonKey, options);
}

module.exports = { createSupabaseClient };
