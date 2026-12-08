// ---------------------------------------------------------------------------
// ECDH P-256 + HKDF-SHA256 + AES-GCM, for APIs that seal their JSON answers.
//
// Kuronime (December 2026) does this: POST /api/v1/episodes/<slug>/stream
// answers {v:1, k, n, c} — the server's ephemeral public key, the AES-GCM nonce
// and the ciphertext. The shared secret is ECDH on P-256, the AES key is HKDF
// with *our* public key as salt and "<namespace>-response-v1:<kind>" as info,
// and the additional authenticated data is "v1:<kind>" (kind = stream, mirror
// or blogger). The page's own player does the same in the browser with
// WebCrypto; QuickJS has no WebCrypto, so the arithmetic lives here.
//
// Only what that envelope needs is implemented: one key pair per session,
// uncompressed public keys, and decrypt-only GCM. SHA-256/HMAC are in
// 25-crypto.js. BigInt is part of the QuickJS build this app ships.
// ---------------------------------------------------------------------------

// Curve constants (FIPS 186-4 / SEC 2, secp256r1).
//
// Built lazily: this file is inlined into every source, and a BigInt() call at
// load time would make all fourteen fail on a runtime without BigInt. Only
// cryptOpenSealed() needs the curve, so nothing is constructed until then.
var P256_CURVE = null;

function p256Curve() {
  if (P256_CURVE) return P256_CURVE;
  if (typeof BigInt !== "function") {
    throw new Error("P-256 tidak didukung runtime ini (BigInt tidak tersedia)");
  }
  P256_CURVE = {
    p: BigInt("0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff"),
    b: BigInt("0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604b"),
    gx: BigInt("0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296"),
    gy: BigInt("0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5"),
    n: BigInt("0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551"),
    zero: BigInt(0),
    one: BigInt(1),
    two: BigInt(2),
    three: BigInt(3),
    four: BigInt(4),
  };
  return P256_CURVE;
}

function p256Mod(value) {
  var c = p256Curve();
  var r = value % c.p;
  return r < c.zero ? r + c.p : r;
}

/** Modular inverse via Fermat (p is prime), square-and-multiply. */
function p256Inv(value) {
  var c = p256Curve();
  var base = p256Mod(value);
  var exp = c.p - c.two;
  var result = c.one;
  while (exp > c.zero) {
    if (exp & c.one) result = (result * base) % c.p;
    base = (base * base) % c.p;
    exp >>= c.one;
  }
  return result;
}

function p256HexToBig(hex) {
  return BigInt("0x" + (String(hex || "").replace(/^0+/, "") || "0"));
}

function p256BigToBytes(value, length) {
  var hex = value.toString(16);
  while (hex.length < length * 2) hex = "0" + hex;
  var out = "";
  for (var i = 0; i < hex.length; i += 2) out += String.fromCharCode(parseInt(hex.substr(i, 2), 16));
  return out;
}

function p256BytesToBig(bytes) {
  var hex = "";
  for (var i = 0; i < bytes.length; i++) {
    var b = bytes.charCodeAt(i) & 0xff;
    hex += (b < 16 ? "0" : "") + b.toString(16);
  }
  return p256HexToBig(hex);
}

// Jacobian points: [X, Y, Z] with x = X/Z^2, y = Y/Z^3. Infinity is Z = 0.
function p256Double(point) {
  var c = p256Curve();
  var x = point[0], y = point[1], z = point[2];
  if (z === c.zero || y === c.zero) return [c.zero, c.one, c.zero];
  var yy = (y * y) % c.p;
  var s = (c.four * x * yy) % c.p;
  var zz = (z * z) % c.p;
  // a = -3, so M = 3X^2 + aZ^4 = 3(X - Z^2)(X + Z^2).
  var m = (c.three * ((x - zz + c.p) % c.p) % c.p) * ((x + zz) % c.p) % c.p;
  var x3 = (m * m - c.two * s) % c.p;
  var yyyy = (yy * yy) % c.p;
  var y3 = (m * ((s - x3 + c.p) % c.p) - BigInt(8) * yyyy) % c.p;
  var z3 = (c.two * y * z) % c.p;
  return [p256Mod(x3), p256Mod(y3), p256Mod(z3)];
}

function p256Add(p1, p2) {
  var c = p256Curve();
  if (p1[2] === c.zero) return p2;
  if (p2[2] === c.zero) return p1;
  var z1z1 = (p1[2] * p1[2]) % c.p;
  var z2z2 = (p2[2] * p2[2]) % c.p;
  var u1 = (p1[0] * z2z2) % c.p;
  var u2 = (p2[0] * z1z1) % c.p;
  var s1 = (p1[1] * p2[2] % c.p) * z2z2 % c.p;
  var s2 = (p2[1] * p1[2] % c.p) * z1z1 % c.p;
  if (u1 === u2) {
    if (s1 !== s2) return [c.zero, c.one, c.zero];
    return p256Double(p1);
  }
  var h = p256Mod(u2 - u1);
  var r = p256Mod(s2 - s1);
  var hh = (h * h) % c.p;
  var hhh = (hh * h) % c.p;
  var v = (u1 * hh) % c.p;
  var x3 = p256Mod(r * r - hhh - c.two * v);
  var y3 = p256Mod(r * (v - x3) - s1 * hhh);
  var z3 = (h * p1[2] % c.p) * p2[2] % c.p;
  return [x3, y3, z3];
}

/** Affine coordinates of a Jacobian point, or null for infinity. */
function p256Affine(point) {
  var c = p256Curve();
  if (point[2] === c.zero) return null;
  var zInv = p256Inv(point[2]);
  var zInv2 = (zInv * zInv) % c.p;
  return [
    (point[0] * zInv2) % c.p,
    (point[1] * zInv2 % c.p) * zInv % c.p,
  ];
}

/** k * G for a scalar k; null when the result is the point at infinity. */
function p256Multiply(k) {
  var c = p256Curve();
  var result = [c.zero, c.one, c.zero];
  var addend = [c.gx, c.gy, c.one];
  var scalar = k;
  while (scalar > c.zero) {
    if (scalar & c.one) result = p256Add(result, addend);
    addend = p256Double(addend);
    scalar >>= c.one;
  }
  return p256Affine(result);
}

/**
 * An ephemeral private scalar.
 *
 * QuickJS has no CSPRNG, and this key only wraps one request's answer, so the
 * scalar is derived from Math.random mixed with the clock and a per-call
 * counter, then hashed. It is not a long-term secret; a repeated scalar would
 * at worst weaken that single exchange.
 */
var P256_RANDOM_COUNTER = 0;
function p256RandomScalar() {
  P256_RANDOM_COUNTER++;
  var seed = "p256|" + new Date().getTime() + "|" + P256_RANDOM_COUNTER;
  for (var i = 0; i < 8; i++) seed += "|" + Math.floor(Math.random() * 4294967296);
  var c = p256Curve();
  var digest = cryptSha256(cryptSha256(seed) + "p256-scalar");
  var scalar = p256BytesToBig(digest) % (c.n - c.one);
  return scalar + c.one;
}

/** Uncompressed public key bytes: 0x04 || X || Y (65 bytes). */
function p256PublicBytes(x, y) {
  return "\x04" + p256BigToBytes(x, 32) + p256BigToBytes(y, 32);
}

/**
 * Read an uncompressed public key. Returns {x, y} or null: compressed points
 * (0x02/0x03) are not produced by this API and are deliberately unsupported.
 */
function p256ParsePublic(bytes) {
  if (!bytes || bytes.length !== 65 || (bytes.charCodeAt(0) & 0xff) !== 0x04) return null;
  var c = p256Curve();
  var x = p256BytesToBig(bytes.slice(1, 33));
  var y = p256BytesToBig(bytes.slice(33, 65));
  if (x >= c.p || y >= c.p) return null;
  // y^2 = x^3 - 3x + b
  var lhs = (y * y) % c.p;
  var rhs = p256Mod(x * x % c.p * x - c.three * x + c.b);
  return lhs === rhs ? { x: x, y: y } : null;
}

/** Shared secret: the x-coordinate of d * peerPublic, as 32 bytes. */
function p256SharedSecret(privateScalar, peerBytes) {
  var peer = p256ParsePublic(peerBytes);
  if (!peer) throw new Error("P-256: kunci publik server tidak valid");
  var c = p256Curve();
  var point = [peer.x, peer.y, c.one];
  var result = [c.zero, c.one, c.zero];
  var scalar = privateScalar;
  while (scalar > c.zero) {
    if (scalar & c.one) result = p256Add(result, point);
    point = p256Double(point);
    scalar >>= c.one;
  }
  var affine = p256Affine(result);
  if (!affine) throw new Error("P-256: hasil ECDH tak hingga");
  return p256BigToBytes(affine[0], 32);
}

// --------------------------------------------------------------- HKDF-SHA256

/** HKDF per RFC 5869. All arguments are byte strings; returns `length` bytes. */
function cryptHkdfSha256(ikm, salt, info, length) {
  var prk = cryptHmacSha256(salt || "", ikm);
  var out = "";
  var previous = "";
  var counter = 1;
  while (out.length < length) {
    previous = cryptHmacSha256(prk, previous + info + String.fromCharCode(counter));
    out += previous;
    counter++;
    if (counter > 255) throw new Error("HKDF: panjang keluaran terlalu besar");
  }
  return out.slice(0, length);
}

// ------------------------------------------------------------------ AES-GCM

/**
 * Multiplication in GF(2^128), the field GCM's GHASH works in.
 *
 * The reduction constant is also built on demand: it is a BigInt literal value,
 * and this file ships inside every source.
 */
function gcmMultiply(x, y) {
  var c = p256Curve();
  var reduction = BigInt("0xe1000000000000000000000000000000");
  var z = c.zero;
  var v = y;
  var bit = BigInt(1) << BigInt(127);
  for (var i = 0; i < 128; i++) {
    if ((x & bit) !== c.zero) z ^= v;
    var low = v & c.one;
    v >>= c.one;
    if (low !== c.zero) v ^= reduction;
    bit >>= c.one;
  }
  return z;
}

function gcmHash(h, blocks) {
  var c = p256Curve();
  var y = c.zero;
  for (var i = 0; i < blocks.length; i += 16) {
    var block = c.zero;
    for (var j = 0; j < 16; j++) {
      block = (block << BigInt(8)) | BigInt(blocks.charCodeAt(i + j) & 0xff);
    }
    y = gcmMultiply(y ^ block, h);
  }
  return y;
}

function gcmPad16(bytes) {
  var rest = bytes.length % 16;
  return rest === 0 ? bytes : bytes + new Array(17 - rest).join("\0");
}

/** The final GHASH block: bit lengths of AAD and ciphertext, each 64-bit BE. */
function gcmLengthBlock(aadLength, ctLength) {
  var out = "";
  var aadBits = aadLength * 8;
  var ctBits = ctLength * 8;
  var ctHigh = Math.floor(ctBits / 4294967296);
  var ctLow = ctBits >>> 0;
  // High half of the 64-bit AAD length is always zero for these payloads.
  out += String.fromCharCode(0, 0, 0, 0);
  out += String.fromCharCode((aadBits >>> 24) & 0xff, (aadBits >>> 16) & 0xff,
    (aadBits >>> 8) & 0xff, aadBits & 0xff);
  out += String.fromCharCode((ctHigh >>> 24) & 0xff, (ctHigh >>> 16) & 0xff,
    (ctHigh >>> 8) & 0xff, ctHigh & 0xff);
  out += String.fromCharCode((ctLow >>> 24) & 0xff, (ctLow >>> 16) & 0xff,
    (ctLow >>> 8) & 0xff, ctLow & 0xff);
  return out;
}

/** AES-key-schedule + single-block encrypt, reusing the abyss AES core. */
function gcmEncryptBlock(keyBytes, block) {
  var schedule = abyssAesExpandKey(keyBytes);
  return cryptStrOf(abyssAesEncryptBlock(cryptBytesOf(block), schedule.w, schedule.Nr));
}

/**
 * Decrypt AES-GCM and verify the tag.
 *
 * @param {string} keyBin  key bytes
 * @param {string} ivBin   12-byte nonce
 * @param {string} ctBin   ciphertext WITHOUT the tag
 * @param {string} tagBin  16-byte tag
 * @param {string} aadBin  additional authenticated data ("" when none)
 * @returns {string} plaintext
 * @throws when the tag does not match, so a wrong key is never read as JSON
 */
function cryptAesGcmDecrypt(keyBin, ivBin, ctBin, tagBin, aadBin) {
  var key = cryptBytesOf(keyBin);
  if (key.length !== 16 && key.length !== 24 && key.length !== 32) {
    throw new Error("AES-GCM key must be 16, 24 or 32 bytes (got " + key.length + ")");
  }
  if (ivBin.length !== 12) throw new Error("AES-GCM nonce must be 12 bytes");
  if (tagBin.length !== 16) throw new Error("AES-GCM tag must be 16 bytes");
  var aad = aadBin || "";

  var h = p256BytesToBig(gcmEncryptBlock(key, new Array(17).join("\0")));
  var ghash = gcmHash(
    h,
    gcmPad16(aad) + gcmPad16(ctBin) + gcmLengthBlock(aad.length, ctBin.length),
  );

  var j0 = ivBin + "\0\0\0\x01";
  var tagMask = p256BytesToBig(gcmEncryptBlock(key, j0));
  var expected = tagMask ^ ghash;
  var actual = p256BytesToBig(tagBin);
  if (expected !== actual) throw new Error("AES-GCM: tag tidak cocok");

  // CTR from J0 + 1.
  var counter = ivBin + "\0\0\0\x02";
  var out = "";
  var offset = 0;
  while (offset < ctBin.length) {
    var stream = gcmEncryptBlock(key, counter);
    var take = Math.min(16, ctBin.length - offset);
    for (var i = 0; i < take; i++) {
      out += String.fromCharCode((ctBin.charCodeAt(offset + i) & 0xff) ^ (stream.charCodeAt(i) & 0xff));
    }
    offset += 16;
    // 32-bit big-endian increment of the last four bytes.
    var lo = ((counter.charCodeAt(12) << 24) | (counter.charCodeAt(13) << 16) |
      (counter.charCodeAt(14) << 8) | counter.charCodeAt(15)) >>> 0;
    lo = (lo + 1) >>> 0;
    counter = counter.slice(0, 12) + String.fromCharCode(
      (lo >>> 24) & 0xff, (lo >>> 16) & 0xff, (lo >>> 8) & 0xff, lo & 0xff,
    );
  }
  return out;
}

// ------------------------------------------------------------- sealed answer

/**
 * Open a {v:1, k, n, c} answer.
 *
 * `c` carries ciphertext||tag because the server encrypts with WebCrypto,
 * which appends the 16-byte tag. A separate `t` is accepted too, so a page
 * that ever ships the tag its own way still opens.
 *
 * @param {object} sealed  parsed response
 * @param {string} publicKeyB64Url  our uncompressed public key (base64url)
 * @param {BigInt} privateScalar    our private scalar
 * @param {string} namespace        document.documentElement.dataset.keyNamespace
 * @param {string} kind             "stream" | "mirror" | "blogger"
 * @returns {object} the decrypted JSON
 */
function cryptOpenSealed(sealed, publicKeyB64Url, privateScalar, namespace, kind) {
  if (!sealed || sealed.v !== 1) throw new Error("jawaban tidak tersegel");
  var serverKey = b64Decode(sealed.k);
  var shared = p256SharedSecret(privateScalar, serverKey);
  var aesKey = cryptHkdfSha256(
    shared,
    b64Decode(publicKeyB64Url),
    utf8Encode(namespace + "-response-v1:" + kind),
    32,
  );
  var body = b64Decode(sealed.c);
  var tag = sealed.t ? b64Decode(sealed.t) : body.slice(body.length - 16);
  var cipher = sealed.t ? body : body.slice(0, body.length - 16);
  var plain = cryptAesGcmDecrypt(
    aesKey,
    b64Decode(sealed.n),
    cipher,
    tag,
    utf8Encode("v1:" + kind),
  );
  return JSON.parse(utf8Decode(plain));
}

/** UTF-8 encode a string into a byte string (00-util has the decoder only). */
function utf8Encode(value) {
  var text = String(value);
  var out = "";
  for (var i = 0; i < text.length; i++) {
    var code = text.charCodeAt(i);
    if (code < 0x80) {
      out += String.fromCharCode(code);
    } else if (code < 0x800) {
      out += String.fromCharCode(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length) {
      var next = text.charCodeAt(++i);
      var cp = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
      out += String.fromCharCode(
        0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f),
        0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f),
      );
    } else {
      out += String.fromCharCode(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    }
  }
  return out;
}
