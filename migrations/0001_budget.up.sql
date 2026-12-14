CREATE TABLE months (
    month         DATE PRIMARY KEY CHECK (EXTRACT(DAY FROM month) = 1),
    income_cents  BIGINT NOT NULL DEFAULT 0 CHECK (income_cents >= 0),
    cushion_cents BIGINT NOT NULL DEFAULT 0 CHECK (cushion_cents >= 0),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE items (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    month        DATE NOT NULL REFERENCES months (month) ON DELETE CASCADE,
    category     TEXT NOT NULL CHECK (category IN ('bill', 'expense', 'debt', 'savings')),
    name         TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
    budget_cents BIGINT NOT NULL CHECK (budget_cents >= 0),
    actual_cents BIGINT CHECK (actual_cents >= 0), -- NULL until the real amount is known
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_items_month ON items (month);

CREATE TABLE spending (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    spent_on     DATE NOT NULL,
    name         TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
    amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_spending_spent_on ON spending (spent_on);
