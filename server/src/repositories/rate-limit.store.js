const { createHmac } = require('node:crypto');
const { QueryTypes } = require('sequelize');
const { getDatabase } = require('../models/database');
const { authConfig } = require('../config/auth');

// Setiap instance memakai penghitung yang sama. Alamat IP mentah tidak disimpan.
class PostgresStore {
    constructor(prefix, db = getDatabase, transaction) {
        this.prefix = prefix;
        this.db = db;
        this.transaction = transaction;
    }

    init({ windowMs }) {
        this.windowMs = windowMs;
    }

    query(sql, key, params = {}) {
        const bucket = createHmac('sha256', authConfig().secret)
            .update('rate-limit:' + this.prefix + ':' + key).digest('hex');
        return this.db().query(sql, {
            type: QueryTypes.SELECT, bind: { bucket, ...params }, transaction: this.transaction,
        });
    }

    async increment(key) {
        // Upsert atomik mencegah hilangnya hit saat beberapa instance menerima permintaan bersamaan.
        const [row] = await this.query(`
            WITH cleanup AS (
                DELETE FROM fintrack_internal.auth_limits WHERE bucket IN (
                    SELECT bucket FROM fintrack_internal.auth_limits
                    WHERE reset_at < statement_timestamp() AND bucket <> $bucket
                    ORDER BY reset_at LIMIT 32 FOR UPDATE SKIP LOCKED
                )
            )
            INSERT INTO fintrack_internal.auth_limits AS current_limit (bucket, hits, reset_at)
            VALUES ($bucket, 1, statement_timestamp() + $duration::integer * interval '1 millisecond')
            ON CONFLICT (bucket) DO UPDATE SET
                hits = CASE WHEN current_limit.reset_at <= statement_timestamp()
                    THEN 1 ELSE current_limit.hits + 1 END,
                reset_at = CASE WHEN current_limit.reset_at <= statement_timestamp()
                    THEN excluded.reset_at ELSE current_limit.reset_at END
            RETURNING hits AS "totalHits", reset_at AS "resetTime"
        `, key, { duration: this.windowMs });
        return row;
    }

    async decrement(key) {
        await this.query(`
            UPDATE fintrack_internal.auth_limits SET hits = greatest(hits - 1, 0)
            WHERE bucket = $bucket AND reset_at > statement_timestamp() RETURNING hits
        `, key);
    }

    async resetKey(key) {
        await this.query('DELETE FROM fintrack_internal.auth_limits WHERE bucket = $bucket RETURNING hits', key);
    }
}

module.exports = { PostgresStore };
