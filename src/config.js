function loadConfig(env = process.env) {
  const supabaseUrl = env.SUPABASE_URL;
  const supabaseAnonKey = env.SUPABASE_ANON_KEY;
  const signupSetting = env.ALLOW_PUBLIC_SIGNUP || "true";

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("SUPABASE_URL and SUPABASE_ANON_KEY must be configured.");
  }
  if (!["true", "false"].includes(signupSetting.toLowerCase())) {
    throw new Error("ALLOW_PUBLIC_SIGNUP must be set to true or false.");
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(supabaseUrl);
  } catch {
    throw new Error("SUPABASE_URL must be a valid URL.");
  }

  if (parsedUrl.protocol !== "https:" && parsedUrl.hostname !== "localhost") {
    throw new Error("SUPABASE_URL must use HTTPS except for localhost.");
  }

  return {
    supabaseUrl: parsedUrl.origin,
    supabaseAnonKey,
    allowPublicSignup: signupSetting.toLowerCase() === "true",
    port: Number.parseInt(env.PORT || "3000", 10),
    nodeEnv: env.NODE_ENV || "development",
  };
}

module.exports = { loadConfig };
