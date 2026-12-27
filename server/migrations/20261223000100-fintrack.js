// Skema PostgreSQL. Semua perubahan dijalankan dalam satu transaksi.
const common = `
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()`;
const owned = `${common},
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT`;
const named = `${owned},
    name varchar(100) NOT NULL CHECK (btrim(name) <> '')`;

const schema = `
CREATE TABLE users (
    ${common},
    name varchar(100) NOT NULL CHECK (btrim(name) <> ''),
    email varchar(254) NOT NULL CHECK (email = btrim(email) AND email <> ''),
    password_hash varchar(255) NOT NULL CHECK (password_hash <> ''),
    role varchar(10) NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
    is_active boolean NOT NULL DEFAULT true
);
CREATE UNIQUE INDEX users_email_unique ON users (lower(email));

CREATE TABLE refresh_tokens (
    ${common},
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash varchar(255) NOT NULL UNIQUE CHECK (token_hash <> ''),
    expires_at timestamptz NOT NULL CHECK (expires_at > created_at),
    revoked_at timestamptz CHECK (revoked_at >= created_at)
);
CREATE INDEX tokens_user_expiry ON refresh_tokens (user_id, expires_at);

CREATE TABLE wallets (
    ${named},
    type varchar(10) NOT NULL CHECK (type IN ('cash','bank','e_wallet')),
    balance numeric(19,2) NOT NULL DEFAULT 0 CHECK (balance <> 'NaN'),
    UNIQUE (user_id, id)
);
CREATE UNIQUE INDEX wallet_name ON wallets (user_id, lower(btrim(name)));

CREATE TABLE categories (
    ${named},
    type varchar(10) NOT NULL CHECK (type IN ('income','expense')),
    UNIQUE (user_id, id, type)
);
CREATE UNIQUE INDEX category_name ON categories (user_id, type, lower(btrim(name)));

CREATE TABLE transactions (
    ${owned},
    wallet_id uuid NOT NULL,
    category_id uuid NOT NULL,
    category_type varchar(10) NOT NULL,
    amount numeric(19,2) NOT NULL CHECK (amount > 0 AND amount <> 'NaN'),
    transaction_date date NOT NULL,
    description varchar(500),
    FOREIGN KEY (user_id, wallet_id) REFERENCES wallets(user_id, id),
    FOREIGN KEY (user_id, category_id, category_type) REFERENCES categories(user_id, id, type)
);
CREATE INDEX transaction_period ON transactions (user_id, transaction_date DESC, id);
CREATE INDEX transaction_wallet ON transactions (user_id, wallet_id, transaction_date);
CREATE INDEX transaction_category ON transactions (user_id, category_id, transaction_date);

CREATE TABLE budgets (
    ${owned},
    category_id uuid NOT NULL,
    category_type varchar(10) NOT NULL DEFAULT 'expense' CHECK (category_type = 'expense'),
    period date NOT NULL CHECK (extract(day FROM period) = 1),
    amount numeric(19,2) NOT NULL CHECK (amount > 0 AND amount <> 'NaN'),
    FOREIGN KEY (user_id, category_id, category_type) REFERENCES categories(user_id, id, type),
    UNIQUE (user_id, period, category_id)
);

CREATE TABLE saving_goals (
    ${named},
    target_amount numeric(19,2) NOT NULL CHECK (target_amount > 0 AND target_amount <> 'NaN'),
    saved_amount numeric(19,2) NOT NULL DEFAULT 0 CHECK (saved_amount >= 0 AND saved_amount <> 'NaN'),
    deadline date NOT NULL
);
CREATE INDEX goals_deadline ON saving_goals (user_id, deadline);

-- Jangan beri jeda akses Data API saat bootstrap baru di Supabase.
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE refresh_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE saving_goals ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION set_transaction_type() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    SELECT type INTO NEW.category_type FROM categories
        WHERE id = NEW.category_id AND user_id = NEW.user_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Kategori tidak tersedia' USING ERRCODE = '23503';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER transaction_type BEFORE INSERT OR UPDATE ON transactions
    FOR EACH ROW EXECUTE FUNCTION set_transaction_type();

CREATE FUNCTION post_wallet_balance() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'UPDATE' THEN
        -- Kunci dompet berurutan ketika transaksi dipindahkan.
        PERFORM id FROM wallets WHERE id IN (OLD.wallet_id, NEW.wallet_id)
            ORDER BY id FOR NO KEY UPDATE;
    END IF;
    IF TG_OP <> 'INSERT' THEN
        UPDATE wallets SET updated_at = now(), balance = balance -
            CASE OLD.category_type WHEN 'income' THEN OLD.amount ELSE -OLD.amount END
            WHERE id = OLD.wallet_id AND user_id = OLD.user_id;
    END IF;
    IF TG_OP <> 'DELETE' THEN
        UPDATE wallets SET updated_at = now(), balance = balance +
            CASE NEW.category_type WHEN 'income' THEN NEW.amount ELSE -NEW.amount END
            WHERE id = NEW.wallet_id AND user_id = NEW.user_id;
    END IF;
    RETURN NULL;
END $$;
CREATE TRIGGER transaction_balance AFTER INSERT OR UPDATE OR DELETE ON transactions
    FOR EACH ROW EXECUTE FUNCTION post_wallet_balance();
`;

const rollback = `
DROP TABLE saving_goals, budgets, transactions, refresh_tokens;
DROP FUNCTION post_wallet_balance(), set_transaction_type();
DROP TABLE categories, wallets;
DROP TABLE users;
`;

function execute(queryInterface, sql) {
    const db = queryInterface.sequelize;
    return db.transaction(transaction => db.query(sql, { transaction }));
}

module.exports = {
    up: queryInterface => execute(queryInterface, schema),
    down: queryInterface => execute(queryInterface, rollback),
};
