package com.luma

import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.beans.factory.annotation.Value
import org.springframework.dao.DuplicateKeyException
import java.security.*
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec
import java.sql.Timestamp
import java.time.Instant

@Service
class AccountService {
    final JdbcTemplate db
    final RequestLimiter limiter
    @Value('${luma.admin-password}') String bootstrapPassword
    @Value('${luma.admin-username:owner}') String bootstrapUsername
    AccountService(JdbcTemplate db, RequestLimiter limiter) { this.db = db; this.limiter = limiter }
    private static String randomToken() {
        byte[] bytes = new byte[32]; new SecureRandom().nextBytes(bytes)
        Base64.urlEncoder.withoutPadding().encodeToString(bytes)
    }
    static String encode(String password, byte[] salt = null) {
        if (salt == null) { salt = new byte[16]; new SecureRandom().nextBytes(salt) }
        def spec = new PBEKeySpec(password.toCharArray(), salt, 210000, 256)
        try { return Base64.encoder.encodeToString(salt) + ':' + Base64.encoder.encodeToString(SecretKeyFactory.getInstance('PBKDF2WithHmacSHA256').generateSecret(spec).encoded) }
        finally { spec.clearPassword() }
    }
    private static boolean matches(String password, String encoded) {
        MessageDigest.isEqual(encode(password, Base64.decoder.decode(encoded.split(':')[0])).bytes, encoded.bytes)
    }
    static String username(String value) {
        String name = value?.trim()?.toLowerCase(Locale.ROOT)
        if (!name || !(name ==~ /[a-z0-9][a-z0-9._@+\-]{2,119}/)) throw new ApiException(400, 'Use 3–120 letters, numbers, dots, underscores or email characters for your sign-in name.')
        name
    }
    static void validatePassword(String password) {
        if (!password || password.length() < 12 || password.length() > 128) throw new ApiException(400, 'Use a password of 12–128 characters.')
    }
    @Transactional
    Map register(String name, String password, String learnerHash) {
        validatePassword(password)
        String normalized = username(name)
        if (db.queryForObject('SELECT COUNT(*) FROM app_account WHERE learner_id = ?', Long, learnerHash) > 0) throw new ApiException(409, 'This profile already has an account. Sign in instead.')
        String id = UUID.randomUUID().toString()
        try { db.update('INSERT INTO app_account (id, username, password_hash, role, learner_id, created_at) VALUES (?, ?, ?, ?, ?, ?)', id, normalized, encode(password), 'LEARNER', learnerHash, Timestamp.from(Instant.now())) }
        catch (DuplicateKeyException e) { throw new ApiException(409, 'That sign-in name or profile is already registered.') }
        session(id, normalized, false)
    }
    Map login(String name, String password, String address, boolean admin = false) {
        limiter.check((admin ? 'admin:' : 'login:') + address, admin ? 5 : 10)
        String normalized = username(name)
        // Bootstrap is one-time. Existing administrator passwords are never silently reset by env changes.
        if (admin && normalized == username(bootstrapUsername) && bootstrapPassword?.length() >= 16 && bootstrapPassword != 'choose-a-long-admin-password') {
            if (db.queryForObject('SELECT COUNT(*) FROM app_account WHERE role = ?', Long, 'ADMIN') == 0) {
                try { db.update('INSERT INTO app_account (id, username, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)', UUID.randomUUID().toString(), normalized, encode(bootstrapPassword), 'ADMIN', Timestamp.from(Instant.now())) }
                catch (DuplicateKeyException ignored) { }
            }
        }
        def found = db.queryForList('SELECT * FROM app_account WHERE username = ? AND role = ?', normalized, admin ? 'ADMIN' : 'LEARNER')
        // Execute a password derivation even for unknown identities.
        String encoded = found ? found[0].password_hash : encode('unknown-account-password', new byte[16])
        if (!matches(password ?: '', encoded) || !found) {
            if (admin) audit(normalized, 'SIGN_IN_FAILED', address)
            throw new ApiException(401, 'Incorrect sign-in name or password.')
        }
        if (admin) audit(normalized, 'SIGN_IN', address)
        session(found[0].id as String, normalized, admin)
    }
    Map session(String id, String name, boolean admin) {
        String token = randomToken()
        Instant expiry = Instant.now().plusSeconds(admin ? 28800 : 2592000)
        db.update('DELETE FROM account_session WHERE expires_at < ?', Timestamp.from(Instant.now()))
        db.update('INSERT INTO account_session (token_hash, account_id, expires_at) VALUES (?, ?, ?)', LearningService.hash(token), id, Timestamp.from(expiry))
        [token: token, expiresAt: expiry.toString(), username: name]
    }
    Map principal(String authorization, String role) {
        if (!authorization?.startsWith('Bearer ') || authorization.size() > 100) throw new ApiException(401, 'Please sign in.')
        def rows = db.queryForList('SELECT a.* FROM account_session s JOIN app_account a ON a.id = s.account_id WHERE s.token_hash = ? AND s.expires_at > ? AND a.role = ?', LearningService.hash(authorization.substring(7)), Timestamp.from(Instant.now()), role)
        if (!rows) throw new ApiException(401, 'Your session has expired. Please sign in again.')
        rows[0]
    }
    void logout(String auth) {
        if (auth?.startsWith('Bearer ')) db.update('DELETE FROM account_session WHERE token_hash = ?', LearningService.hash(auth.substring(7)))
    }
    void audit(String user, String action, String address = '') {
        db.update('INSERT INTO admin_audit (id, username, action, client_address, occurred_at) VALUES (?, ?, ?, ?, ?)', UUID.randomUUID().toString(), user, action, address, Timestamp.from(Instant.now()))
    }
    Map addAdmin(String auth, String name, String password, String address) {
        def owner = principal(auth, 'ADMIN'); validatePassword(password); String normalized = username(name)
        if (normalized.length() > 60) throw new ApiException(400, 'Administrator names must be at most 60 characters.')
        try { db.update('INSERT INTO app_account (id, username, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)', UUID.randomUUID().toString(), normalized, encode(password), 'ADMIN', Timestamp.from(Instant.now())) }
        catch (DuplicateKeyException e) { throw new ApiException(409, 'That sign-in name is already registered.') }
        audit(owner.username as String, 'CREATE_ADMIN:' + normalized, address)
        [username: normalized]
    }
}
