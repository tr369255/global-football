// Lược đồ và hàm PL/pgSQL của GLOBAL WALLET (chỉ thêm mới, chạy lại an toàn).
export const DDL: string[] = [
  `CREATE EXTENSION IF NOT EXISTS pgcrypto`,
  `CREATE TABLE IF NOT EXISTS gw_currencies (
     code TEXT PRIMARY KEY CHECK (code ~ '^[A-Z]{3}$'),
     name TEXT NOT NULL,
     minor_unit SMALLINT NOT NULL CHECK (minor_unit BETWEEN 0 AND 4),
     active BOOLEAN NOT NULL DEFAULT TRUE
   )`,
  `INSERT INTO gw_currencies (code, name, minor_unit) VALUES ('USD', 'Đô la Mỹ', 2), ('KHR', 'Riel Campuchia', 0), ('VND', 'Đồng Việt Nam', 0)
   ON CONFLICT (code) DO NOTHING`,
  `CREATE TABLE IF NOT EXISTS gw_wallets (
     id BIGSERIAL PRIMARY KEY,
     user_id INTEGER NOT NULL REFERENCES gf_users(id) ON DELETE RESTRICT,
     currency TEXT NOT NULL REFERENCES gw_currencies(code),
     balance_minor BIGINT NOT NULL DEFAULT 0 CHECK (balance_minor >= 0),
     status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'frozen')),
     version INTEGER NOT NULL DEFAULT 0,
     created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
     updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
     CONSTRAINT gw_wallets_user_currency UNIQUE (user_id, currency)
   )`,
  `CREATE TABLE IF NOT EXISTS gw_services (
     id SERIAL PRIMARY KEY,
     code TEXT NOT NULL UNIQUE CHECK (code ~ '^[a-z0-9-]{2,40}$'),
     name TEXT NOT NULL,
     description TEXT,
     price_minor BIGINT NOT NULL CHECK (price_minor > 0),
     currency TEXT NOT NULL REFERENCES gw_currencies(code),
     active BOOLEAN NOT NULL DEFAULT TRUE,
     created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
     updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
   )`,
  `CREATE TABLE IF NOT EXISTS gw_transactions (
     id BIGSERIAL PRIMARY KEY,
     ref TEXT NOT NULL UNIQUE,
     wallet_id BIGINT NOT NULL REFERENCES gw_wallets(id),
     user_id INTEGER NOT NULL REFERENCES gf_users(id),
     type TEXT NOT NULL CHECK (type IN ('topup', 'payment', 'refund')),
     amount_minor BIGINT NOT NULL CHECK (amount_minor <> 0),
     currency TEXT NOT NULL REFERENCES gw_currencies(code),
     status TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'failed', 'reversed')),
     idempotency_key TEXT NOT NULL CHECK (length(idempotency_key) BETWEEN 8 AND 80),
     related_txn_id BIGINT REFERENCES gw_transactions(id),
     order_id BIGINT,
     gateway_ref TEXT UNIQUE,
     note TEXT,
     created_by TEXT NOT NULL,
     created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
     completed_at TIMESTAMPTZ,
     CONSTRAINT gw_txn_idem UNIQUE (user_id, type, idempotency_key)
   )`,
  `CREATE INDEX IF NOT EXISTS gw_txn_user_time ON gw_transactions (user_id, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS gw_orders (
     id BIGSERIAL PRIMARY KEY,
     user_id INTEGER NOT NULL REFERENCES gf_users(id),
     service_id INTEGER NOT NULL REFERENCES gw_services(id),
     service_name TEXT NOT NULL,
     amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),
     refunded_minor BIGINT NOT NULL DEFAULT 0 CHECK (refunded_minor >= 0),
     currency TEXT NOT NULL REFERENCES gw_currencies(code),
     status TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('paid', 'partially_refunded', 'refunded')),
     txn_id BIGINT NOT NULL REFERENCES gw_transactions(id),
     created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
     CHECK (refunded_minor <= amount_minor)
   )`,
  `CREATE TABLE IF NOT EXISTS gw_ledger_entries (
     id BIGSERIAL PRIMARY KEY,
     txn_id BIGINT NOT NULL REFERENCES gw_transactions(id),
     account TEXT NOT NULL,
     debit_minor BIGINT NOT NULL DEFAULT 0 CHECK (debit_minor >= 0),
     credit_minor BIGINT NOT NULL DEFAULT 0 CHECK (credit_minor >= 0),
     currency TEXT NOT NULL REFERENCES gw_currencies(code),
     created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
     CHECK ((debit_minor = 0) <> (credit_minor = 0))
   )`,
  `CREATE INDEX IF NOT EXISTS gw_ledger_txn ON gw_ledger_entries (txn_id)`,
  `CREATE TABLE IF NOT EXISTS gw_refunds (
     id BIGSERIAL PRIMARY KEY,
     order_id BIGINT NOT NULL REFERENCES gw_orders(id),
     amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),
     reason TEXT NOT NULL,
     status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
     requested_by TEXT NOT NULL,
     decided_by TEXT,
     txn_id BIGINT REFERENCES gw_transactions(id),
     created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
     decided_at TIMESTAMPTZ
   )`,
  `CREATE TABLE IF NOT EXISTS gw_reconciliation (
     id BIGSERIAL PRIMARY KEY,
     run_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
     currency TEXT NOT NULL,
     wallets_total BIGINT NOT NULL,
     ledger_total BIGINT NOT NULL,
     unbalanced_txns INTEGER NOT NULL,
     diff BIGINT NOT NULL,
     status TEXT NOT NULL CHECK (status IN ('ok', 'mismatch')),
     run_by TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS gw_audit_log (
     id BIGSERIAL PRIMARY KEY,
     actor TEXT NOT NULL,
     action TEXT NOT NULL,
     target TEXT,
     detail JSONB NOT NULL DEFAULT '{}'::jsonb,
     ip TEXT,
     user_agent TEXT,
     prev_hash TEXT NOT NULL,
     hash TEXT NOT NULL,
     created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
   )`,

  // ----- Chỉ các hàm gw_* được đổi số dư (cờ gw.allow trong giao dịch hiện tại) -----
  `CREATE OR REPLACE FUNCTION gw_guard_balance() RETURNS trigger LANGUAGE plpgsql AS $$
   BEGIN
     IF NEW.balance_minor IS DISTINCT FROM OLD.balance_minor AND coalesce(current_setting('gw.allow', true), '') <> 'on' THEN
       RAISE EXCEPTION 'GW_DIRECT_BALANCE_EDIT_FORBIDDEN';
     END IF;
     IF NEW.user_id <> OLD.user_id OR NEW.currency <> OLD.currency THEN
       RAISE EXCEPTION 'GW_WALLET_IMMUTABLE';
     END IF;
     NEW.updated_at := NOW();
     RETURN NEW;
   END $$`,
  `DROP TRIGGER IF EXISTS gw_wallets_guard ON gw_wallets`,
  `CREATE TRIGGER gw_wallets_guard BEFORE UPDATE ON gw_wallets FOR EACH ROW EXECUTE FUNCTION gw_guard_balance()`,
  `CREATE OR REPLACE FUNCTION gw_append_only() RETURNS trigger LANGUAGE plpgsql AS $$
   BEGIN RAISE EXCEPTION 'GW_APPEND_ONLY'; END $$`,
  `DROP TRIGGER IF EXISTS gw_ledger_append_only ON gw_ledger_entries`,
  `CREATE TRIGGER gw_ledger_append_only BEFORE UPDATE OR DELETE ON gw_ledger_entries FOR EACH ROW EXECUTE FUNCTION gw_append_only()`,
  `DROP TRIGGER IF EXISTS gw_audit_append_only ON gw_audit_log`,
  `CREATE TRIGGER gw_audit_append_only BEFORE UPDATE OR DELETE ON gw_audit_log FOR EACH ROW EXECUTE FUNCTION gw_append_only()`,
  `CREATE OR REPLACE FUNCTION gw_no_delete() RETURNS trigger LANGUAGE plpgsql AS $$
   BEGIN RAISE EXCEPTION 'GW_DELETE_FORBIDDEN'; END $$`,
  `DROP TRIGGER IF EXISTS gw_txn_no_delete ON gw_transactions`,
  `CREATE TRIGGER gw_txn_no_delete BEFORE DELETE ON gw_transactions FOR EACH ROW EXECUTE FUNCTION gw_no_delete()`,
  `DROP TRIGGER IF EXISTS gw_wallet_no_delete ON gw_wallets`,
  `CREATE TRIGGER gw_wallet_no_delete BEFORE DELETE ON gw_wallets FOR EACH ROW EXECUTE FUNCTION gw_no_delete()`,

  // ----- Tiện ích -----
  `CREATE OR REPLACE FUNCTION gw_new_ref() RETURNS TEXT LANGUAGE sql AS $$
     SELECT 'GW-' || to_char(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYMMDD') || '-' || upper(encode(gen_random_bytes(5), 'hex'))
   $$`,
  `CREATE OR REPLACE FUNCTION gw_audit(p_actor TEXT, p_action TEXT, p_target TEXT, p_detail JSONB, p_ip TEXT, p_ua TEXT)
   RETURNS VOID LANGUAGE plpgsql AS $$
   DECLARE v_prev TEXT; v_now TIMESTAMPTZ := clock_timestamp();
   BEGIN
     PERFORM pg_advisory_xact_lock(771100);
     SELECT hash INTO v_prev FROM gw_audit_log ORDER BY id DESC LIMIT 1;
     v_prev := coalesce(v_prev, 'GENESIS');
     INSERT INTO gw_audit_log (actor, action, target, detail, ip, user_agent, prev_hash, hash, created_at)
     VALUES (p_actor, p_action, p_target, coalesce(p_detail, '{}'::jsonb), p_ip, p_ua, v_prev,
             encode(digest(v_prev || '|' || p_actor || '|' || p_action || '|' || coalesce(p_target, '') || '|' || coalesce(p_detail, '{}'::jsonb)::text || '|' || v_now::text, 'sha256'), 'hex'),
             v_now);
   END $$`,
  `CREATE OR REPLACE FUNCTION gw_wallet_for(p_user INTEGER, p_currency TEXT) RETURNS BIGINT LANGUAGE plpgsql AS $$
   DECLARE v_id BIGINT;
   BEGIN
     INSERT INTO gw_wallets (user_id, currency) VALUES (p_user, p_currency) ON CONFLICT (user_id, currency) DO NOTHING;
     SELECT id INTO v_id FROM gw_wallets WHERE user_id = p_user AND currency = p_currency;
     RETURN v_id;
   END $$`,

  // ----- Thanh toán dịch vụ (idempotent) -----
  `CREATE OR REPLACE FUNCTION gw_pay(p_user INTEGER, p_service INTEGER, p_idem TEXT, p_actor TEXT, p_ip TEXT, p_ua TEXT)
   RETURNS TABLE (txn_ref TEXT, order_id BIGINT, balance_minor BIGINT, replay BOOLEAN) LANGUAGE plpgsql AS $$
   #variable_conflict use_column
   DECLARE s gw_services%ROWTYPE; w gw_wallets%ROWTYPE; v_wid BIGINT; v_txn BIGINT; v_ref TEXT; v_order BIGINT; ex RECORD;
   BEGIN
     SELECT * INTO s FROM gw_services WHERE id = p_service;
     IF NOT FOUND OR NOT s.active THEN RAISE EXCEPTION 'GW_SERVICE_UNAVAILABLE'; END IF;
     v_wid := gw_wallet_for(p_user, s.currency);
     SELECT * INTO w FROM gw_wallets WHERE id = v_wid FOR UPDATE;
     SELECT t.ref, t.order_id INTO ex FROM gw_transactions t WHERE t.user_id = p_user AND t.type = 'payment' AND t.idempotency_key = p_idem;
     IF FOUND THEN RETURN QUERY SELECT ex.ref, ex.order_id, w.balance_minor, TRUE; RETURN; END IF;
     IF w.status <> 'active' THEN RAISE EXCEPTION 'GW_WALLET_FROZEN'; END IF;
     IF w.balance_minor < s.price_minor THEN RAISE EXCEPTION 'GW_INSUFFICIENT_FUNDS'; END IF;
     PERFORM set_config('gw.allow', 'on', true);
     UPDATE gw_wallets SET balance_minor = balance_minor - s.price_minor, version = version + 1 WHERE id = w.id;
     PERFORM set_config('gw.allow', 'off', true);
     v_ref := gw_new_ref();
     INSERT INTO gw_transactions (ref, wallet_id, user_id, type, amount_minor, currency, status, idempotency_key, note, created_by, completed_at)
     VALUES (v_ref, w.id, p_user, 'payment', -s.price_minor, s.currency, 'completed', p_idem, s.name, p_actor, NOW()) RETURNING id INTO v_txn;
     INSERT INTO gw_orders (user_id, service_id, service_name, amount_minor, currency, txn_id)
     VALUES (p_user, s.id, s.name, s.price_minor, s.currency, v_txn) RETURNING id INTO v_order;
     UPDATE gw_transactions SET order_id = v_order WHERE id = v_txn;
     INSERT INTO gw_ledger_entries (txn_id, account, debit_minor, currency) VALUES (v_txn, 'user:' || w.id, s.price_minor, s.currency);
     INSERT INTO gw_ledger_entries (txn_id, account, credit_minor, currency) VALUES (v_txn, 'revenue:' || s.currency, s.price_minor, s.currency);
     PERFORM gw_audit(p_actor, 'payment', v_ref, jsonb_build_object('user_id', p_user, 'service', s.code, 'amount_minor', s.price_minor, 'currency', s.currency, 'order_id', v_order), p_ip, p_ua);
     RETURN QUERY SELECT v_ref, v_order, w.balance_minor - s.price_minor, FALSE;
   END $$`,

  // ----- Nạp tiền: tạo yêu cầu chờ cổng thanh toán xác nhận -----
  `CREATE OR REPLACE FUNCTION gw_topup_create(p_user INTEGER, p_currency TEXT, p_amount BIGINT, p_idem TEXT, p_actor TEXT, p_ip TEXT, p_ua TEXT)
   RETURNS TABLE (txn_ref TEXT, replay BOOLEAN) LANGUAGE plpgsql AS $$
   DECLARE w BIGINT; v_ref TEXT; ex TEXT;
   BEGIN
     IF p_amount <= 0 THEN RAISE EXCEPTION 'GW_BAD_AMOUNT'; END IF;
     IF NOT EXISTS (SELECT 1 FROM gw_currencies WHERE code = p_currency AND active) THEN RAISE EXCEPTION 'GW_BAD_CURRENCY'; END IF;
     w := gw_wallet_for(p_user, p_currency);
     SELECT ref INTO ex FROM gw_transactions WHERE user_id = p_user AND type = 'topup' AND idempotency_key = p_idem;
     IF FOUND THEN RETURN QUERY SELECT ex, TRUE; RETURN; END IF;
     v_ref := gw_new_ref();
     INSERT INTO gw_transactions (ref, wallet_id, user_id, type, amount_minor, currency, status, idempotency_key, note, created_by)
     VALUES (v_ref, w, p_user, 'topup', p_amount, p_currency, 'pending', p_idem, 'Nạp qua cổng thanh toán', p_actor);
     PERFORM gw_audit(p_actor, 'topup_create', v_ref, jsonb_build_object('user_id', p_user, 'amount_minor', p_amount, 'currency', p_currency), p_ip, p_ua);
     RETURN QUERY SELECT v_ref, FALSE;
   END $$`,

  // ----- Nạp tiền: cổng thanh toán xác nhận (webhook đã kiểm chữ ký) -----
  `CREATE OR REPLACE FUNCTION gw_topup_confirm(p_ref TEXT, p_gateway_ref TEXT, p_amount BIGINT, p_currency TEXT, p_ok BOOLEAN, p_ip TEXT)
   RETURNS TEXT LANGUAGE plpgsql AS $$
   DECLARE t gw_transactions%ROWTYPE;
   BEGIN
     SELECT * INTO t FROM gw_transactions WHERE ref = p_ref AND type = 'topup' FOR UPDATE;
     IF NOT FOUND THEN RAISE EXCEPTION 'GW_TXN_NOT_FOUND'; END IF;
     IF t.status <> 'pending' THEN RETURN 'already_' || t.status; END IF;
     IF NOT p_ok THEN
       UPDATE gw_transactions SET status = 'failed', gateway_ref = p_gateway_ref, completed_at = NOW() WHERE id = t.id;
       PERFORM gw_audit('gateway', 'topup_failed', p_ref, jsonb_build_object('gateway_ref', p_gateway_ref), p_ip, NULL);
       RETURN 'failed';
     END IF;
     IF t.amount_minor <> p_amount OR t.currency <> p_currency THEN RAISE EXCEPTION 'GW_AMOUNT_MISMATCH'; END IF;
     PERFORM 1 FROM gw_wallets WHERE id = t.wallet_id FOR UPDATE;
     PERFORM set_config('gw.allow', 'on', true);
     UPDATE gw_wallets SET balance_minor = balance_minor + t.amount_minor, version = version + 1 WHERE id = t.wallet_id;
     PERFORM set_config('gw.allow', 'off', true);
     UPDATE gw_transactions SET status = 'completed', gateway_ref = p_gateway_ref, completed_at = NOW() WHERE id = t.id;
     INSERT INTO gw_ledger_entries (txn_id, account, debit_minor, currency) VALUES (t.id, 'gateway_clearing:' || t.currency, t.amount_minor, t.currency);
     INSERT INTO gw_ledger_entries (txn_id, account, credit_minor, currency) VALUES (t.id, 'user:' || t.wallet_id, t.amount_minor, t.currency);
     PERFORM gw_audit('gateway', 'topup_completed', p_ref, jsonb_build_object('gateway_ref', p_gateway_ref, 'amount_minor', p_amount, 'currency', p_currency), p_ip, NULL);
     RETURN 'completed';
   END $$`,

  // ----- Hoàn tiền: tạo yêu cầu -----
  `CREATE OR REPLACE FUNCTION gw_refund_request(p_order BIGINT, p_amount BIGINT, p_reason TEXT, p_actor TEXT, p_ip TEXT, p_ua TEXT)
   RETURNS BIGINT LANGUAGE plpgsql AS $$
   DECLARE o gw_orders%ROWTYPE; v_pending BIGINT; v_id BIGINT;
   BEGIN
     SELECT * INTO o FROM gw_orders WHERE id = p_order FOR UPDATE;
     IF NOT FOUND THEN RAISE EXCEPTION 'GW_ORDER_NOT_FOUND'; END IF;
     SELECT coalesce(sum(amount_minor), 0) INTO v_pending FROM gw_refunds WHERE order_id = p_order AND status = 'pending';
     IF p_amount <= 0 OR p_amount > o.amount_minor - o.refunded_minor - v_pending THEN RAISE EXCEPTION 'GW_REFUND_TOO_LARGE'; END IF;
     INSERT INTO gw_refunds (order_id, amount_minor, reason, requested_by) VALUES (p_order, p_amount, p_reason, p_actor) RETURNING id INTO v_id;
     PERFORM gw_audit(p_actor, 'refund_request', 'refund:' || v_id, jsonb_build_object('order_id', p_order, 'amount_minor', p_amount, 'reason', p_reason), p_ip, p_ua);
     RETURN v_id;
   END $$`,

  // ----- Hoàn tiền: duyệt / từ chối (hoàn về ví) -----
  `CREATE OR REPLACE FUNCTION gw_refund_decide(p_refund BIGINT, p_approve BOOLEAN, p_actor TEXT, p_ip TEXT, p_ua TEXT)
   RETURNS TEXT LANGUAGE plpgsql AS $$
   DECLARE r gw_refunds%ROWTYPE; o gw_orders%ROWTYPE; w BIGINT; v_txn BIGINT; v_ref TEXT;
   BEGIN
     SELECT * INTO r FROM gw_refunds WHERE id = p_refund FOR UPDATE;
     IF NOT FOUND THEN RAISE EXCEPTION 'GW_REFUND_NOT_FOUND'; END IF;
     IF r.status <> 'pending' THEN RETURN 'already_' || r.status; END IF;
     IF NOT p_approve THEN
       UPDATE gw_refunds SET status = 'rejected', decided_by = p_actor, decided_at = NOW() WHERE id = r.id;
       PERFORM gw_audit(p_actor, 'refund_rejected', 'refund:' || r.id, jsonb_build_object('order_id', r.order_id), p_ip, p_ua);
       RETURN 'rejected';
     END IF;
     SELECT * INTO o FROM gw_orders WHERE id = r.order_id FOR UPDATE;
     IF r.amount_minor > o.amount_minor - o.refunded_minor THEN RAISE EXCEPTION 'GW_REFUND_TOO_LARGE'; END IF;
     w := gw_wallet_for(o.user_id, o.currency);
     PERFORM 1 FROM gw_wallets WHERE id = w FOR UPDATE;
     PERFORM set_config('gw.allow', 'on', true);
     UPDATE gw_wallets SET balance_minor = balance_minor + r.amount_minor, version = version + 1 WHERE id = w;
     PERFORM set_config('gw.allow', 'off', true);
     v_ref := gw_new_ref();
     INSERT INTO gw_transactions (ref, wallet_id, user_id, type, amount_minor, currency, status, idempotency_key, related_txn_id, order_id, note, created_by, completed_at)
     VALUES (v_ref, w, o.user_id, 'refund', r.amount_minor, o.currency, 'completed', 'refund-' || r.id, o.txn_id, o.id, 'Hoàn tiền: ' || r.reason, p_actor, NOW()) RETURNING id INTO v_txn;
     INSERT INTO gw_ledger_entries (txn_id, account, debit_minor, currency) VALUES (v_txn, 'revenue:' || o.currency, r.amount_minor, o.currency);
     INSERT INTO gw_ledger_entries (txn_id, account, credit_minor, currency) VALUES (v_txn, 'user:' || w, r.amount_minor, o.currency);
     UPDATE gw_orders SET refunded_minor = refunded_minor + r.amount_minor,
       status = CASE WHEN refunded_minor + r.amount_minor >= amount_minor THEN 'refunded' ELSE 'partially_refunded' END WHERE id = o.id;
     UPDATE gw_refunds SET status = 'approved', decided_by = p_actor, decided_at = NOW(), txn_id = v_txn WHERE id = r.id;
     PERFORM gw_audit(p_actor, 'refund_approved', v_ref, jsonb_build_object('refund_id', r.id, 'order_id', o.id, 'amount_minor', r.amount_minor, 'currency', o.currency), p_ip, p_ua);
     RETURN 'approved';
   END $$`,

  // ----- Khóa / mở ví -----
  `CREATE OR REPLACE FUNCTION gw_set_wallet_status(p_wallet BIGINT, p_status TEXT, p_actor TEXT, p_ip TEXT, p_ua TEXT)
   RETURNS VOID LANGUAGE plpgsql AS $$
   BEGIN
     UPDATE gw_wallets SET status = p_status WHERE id = p_wallet;
     IF NOT FOUND THEN RAISE EXCEPTION 'GW_WALLET_NOT_FOUND'; END IF;
     PERFORM gw_audit(p_actor, 'wallet_' || p_status, 'wallet:' || p_wallet, '{}'::jsonb, p_ip, p_ua);
   END $$`,

  // ----- Đối soát: số dư ví = sổ cái tài khoản người dùng; mọi giao dịch cân Nợ/Có -----
  `CREATE OR REPLACE FUNCTION gw_reconcile(p_actor TEXT, p_ip TEXT, p_ua TEXT)
   RETURNS SETOF gw_reconciliation LANGUAGE plpgsql AS $$
   DECLARE c RECORD; v_w BIGINT; v_l BIGINT; v_u INTEGER;
   BEGIN
     FOR c IN SELECT code FROM gw_currencies LOOP
       SELECT coalesce(sum(balance_minor), 0) INTO v_w FROM gw_wallets WHERE currency = c.code;
       SELECT coalesce(sum(credit_minor - debit_minor), 0) INTO v_l FROM gw_ledger_entries WHERE currency = c.code AND account LIKE 'user:%';
       SELECT count(*) INTO v_u FROM (
         SELECT e.txn_id FROM gw_ledger_entries e WHERE e.currency = c.code GROUP BY e.txn_id HAVING sum(e.debit_minor) <> sum(e.credit_minor)
       ) x;
       INSERT INTO gw_reconciliation (currency, wallets_total, ledger_total, unbalanced_txns, diff, status, run_by)
       VALUES (c.code, v_w, v_l, v_u, v_w - v_l, CASE WHEN v_w = v_l AND v_u = 0 THEN 'ok' ELSE 'mismatch' END, p_actor);
     END LOOP;
     PERFORM gw_audit(p_actor, 'reconcile', NULL, '{}'::jsonb, p_ip, p_ua);
     RETURN QUERY SELECT * FROM gw_reconciliation WHERE run_at >= NOW() - interval '1 second' AND run_by = p_actor ORDER BY id DESC;
   END $$`,
];

