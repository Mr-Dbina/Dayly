-- Supabase also serves the public schema through its own API. With row level security on and no
-- policies, that API returns nothing. This server owns the tables, so it is not affected.
ALTER TABLE months ENABLE ROW LEVEL SECURITY;
ALTER TABLE items ENABLE ROW LEVEL SECURITY;
ALTER TABLE spending ENABLE ROW LEVEL SECURITY;
ALTER TABLE _sqlx_migrations ENABLE ROW LEVEL SECURITY;
