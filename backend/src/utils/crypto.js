import crypto from 'crypto';

function decodeKey(keyString) {
  if (!keyString) {
    throw new Error('Missing GOOGLE_TOKEN_ENCRYPTION_KEY');
  }

  const trimmed = String(keyString).trim();

  let key;
  try {
    key = Buffer.from(trimmed, 'base64');
  } catch {
    key = null;
  }

  if (!key || key.length !== 32) {
    try {
      key = Buffer.from(trimmed, 'hex');
    } catch {
      key = null;
    }
  }

  if (!key || key.length !== 32) {
    throw new Error('GOOGLE_TOKEN_ENCRYPTION_KEY must be 32 bytes (base64 or hex)');
  }

  return key;
}

export function encryptString(plainText, keyString) {
  if (plainText === null || plainText === undefined) return null;
  const key = decodeKey(keyString);
  const iv = crypto.randomBytes(12);

  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(String(plainText), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return `v1:${iv.toString('base64')}:${tag.toString('base64')}:${ciphertext.toString('base64')}`;
}

export function decryptString(encText, keyString) {
  if (encText === null || encText === undefined) return null;
  const key = decodeKey(keyString);

  const s = String(encText);
  if (!s.startsWith('v1:')) {
    throw new Error('Unsupported encrypted token format');
  }

  const parts = s.split(':');
  if (parts.length !== 4) {
    throw new Error('Invalid encrypted token format');
  }

  const iv = Buffer.from(parts[1], 'base64');
  const tag = Buffer.from(parts[2], 'base64');
  const ciphertext = Buffer.from(parts[3], 'base64');

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);

  const plain = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return plain.toString('utf8');
}
