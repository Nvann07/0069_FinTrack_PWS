// Tabel operasional di luar skema public Supabase.
const up = `
    CREATE SCHEMA fintrack_internal;
    REVOKE ALL ON SCHEMA fintrack_internal FROM PUBLIC;
    CREATE TABLE fintrack_internal.auth_limits (
        bucket char(64) PRIMARY KEY,
        hits integer NOT NULL CHECK (hits >= 0),
        reset_at timestamptz NOT NULL
    );
    CREATE INDEX auth_limits_expiry ON fintrack_internal.auth_limits (reset_at);
    ALTER TABLE fintrack_internal.auth_limits ENABLE ROW LEVEL SECURITY;
`;
const down = `
    DROP TABLE fintrack_internal.auth_limits;
    DROP SCHEMA fintrack_internal;
`;

function run({ sequelize }, sql, transaction) {
    if (transaction) return sequelize.query(sql, { transaction });
    return sequelize.transaction(tx => sequelize.query(sql, { transaction: tx }));
}

module.exports = {
    up: (db, types, transaction) => run(db, up, transaction),
    down: (db, types, transaction) => run(db, down, transaction),
};
