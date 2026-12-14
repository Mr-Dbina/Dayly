-- The day a bill was paid, an expense spent or savings put away. NULL until then.
ALTER TABLE items ADD COLUMN done_on DATE;
-- The real day is unknown for older items; the first of the month keeps month and year totals right.
UPDATE items SET done_on = month WHERE actual_cents IS NOT NULL;
