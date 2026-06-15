'use strict';

/**
 * CRYPTO — hashing, HMAC, secure randomness, and symmetric encryption.
 *
 * The `crypto` module wraps OpenSSL. The rules that matter:
 *   - Hash passwords with a SLOW, salted algorithm (bcrypt/scrypt/argon2),
 *     never a plain SHA. We use scrypt here (built in); the API uses bcrypt.
 *   - Use randomBytes/randomUUID for tokens, never Math.random().
 *   - For symmetric encryption prefer an AEAD cipher like AES-256-GCM, which
 *     also authenticates the ciphertext (detects tampering).
 */

const crypto = require('node:crypto');

function run() {
  console.log('\n=== CRYPTO ===');

  // 1) Fast hash — for integrity/checksums, NOT for passwords.
  const sha = crypto.createHash('sha256').update('hello world').digest('hex');
  console.log(`  sha256("hello world") = ${sha.slice(0, 16)}...`);

  // 2) HMAC — a keyed hash, used to sign/verify messages (e.g. webhooks).
  const hmac = crypto.createHmac('sha256', 'secret-key').update('payload').digest('hex');
  console.log(`  hmac = ${hmac.slice(0, 16)}...`);

  // 3) Secure random — tokens, ids, nonces.
  console.log(`  randomUUID = ${crypto.randomUUID()}`);
  console.log(`  random token = ${crypto.randomBytes(16).toString('hex')}`);

  // 4) Password hashing with scrypt (slow + salted). Store salt alongside hash.
  const password = 'correct-horse-battery-staple';
  const salt = crypto.randomBytes(16);
  const derived = crypto.scryptSync(password, salt, 32).toString('hex');
  // Verify by deriving again and comparing in constant time.
  const check = crypto.scryptSync(password, salt, 32).toString('hex');
  const matches = crypto.timingSafeEqual(Buffer.from(derived), Buffer.from(check));
  console.log(`  scrypt password verify = ${matches}`);

  // 5) Authenticated symmetric encryption with AES-256-GCM.
  const key = crypto.randomBytes(32); // 256-bit key
  const iv = crypto.randomBytes(12); // 96-bit nonce recommended for GCM
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const secret = 'top secret message';
  const encrypted = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag(); // must be stored to decrypt

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
  console.log(`  aes-256-gcm round-trip ok = ${decrypted === secret}`);
}

module.exports = { run };

if (require.main === module) run();
