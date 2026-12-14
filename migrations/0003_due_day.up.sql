-- The day of the month a bill is due. NULL when there is none. 31 means the last day in shorter months.
ALTER TABLE items ADD COLUMN due_day SMALLINT CHECK (due_day BETWEEN 1 AND 31);
