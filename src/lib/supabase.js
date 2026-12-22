import { createClient } from "@supabase/supabase-js";

const PAGE = 1000;

// Server-side only and read-only: the anon key, no cookies, so pages can be cached.
export const supabase = () =>
  createClient(process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false },
  });

/** Every row of a query, past the server's 1,000-row limit. `query` builds it afresh for each page. */
export async function allRows(query) {
  const rows = [];
  for (;;) {
    const { data, error } = await query().range(rows.length, rows.length + PAGE - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < PAGE) return rows;
  }
}
