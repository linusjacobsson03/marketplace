// Centraliserad miljöläsning för Supabase.
//
// Supabase introducerade 2025 nya API-nyckelformat:
//   - sb_publishable_…  (ersätter "anon" — får exponeras i klienten)
//   - sb_secret_…       (ersätter "service_role" — server-side ENDAST)
//
// Båda formaten fungerar med @supabase/ssr. Vi accepterar både gamla och nya
// namnsättningar så det är likgiltigt vilket du klistrar in i .env.local.

// Använder || (inte ??) så att en tom sträng i .env.local också faller tillbaka
// till nästa alternativ. Annars blockerar tomma `KEY=`-rader fallbacken.
export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "";

export const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "";

export const SUPABASE_SECRET_KEY =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  "";

export function assertPublicEnv() {
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    throw new Error(
      "Supabase saknar konfiguration. Sätt NEXT_PUBLIC_SUPABASE_URL och NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (eller NEXT_PUBLIC_SUPABASE_ANON_KEY) i .env.local",
    );
  }
}

export function assertSecretEnv() {
  if (!SUPABASE_SECRET_KEY) {
    throw new Error(
      "Supabase saknar SUPABASE_SECRET_KEY (eller SUPABASE_SERVICE_ROLE_KEY) i .env.local",
    );
  }
}
