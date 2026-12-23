// Opt-in local user presence check only. No account login or network requests.
const key = "sandbox-device-check-v1";
export function enabled() {
  try {
    return typeof window !== "undefined" && !!localStorage.getItem(key);
  } catch {
    return false;
  }
}
export const disable = () => localStorage.removeItem(key);
const random = () => crypto.getRandomValues(new Uint8Array(32));
const encode = (buffer: ArrayBuffer) =>
  btoa(String.fromCharCode(...Array.from(new Uint8Array(buffer))))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
const decode = (value: string) =>
  Uint8Array.from(atob(value.replaceAll("-", "+").replaceAll("_", "/")), (c) =>
    c.charCodeAt(0),
  );
async function checkResponse(
  response: AuthenticatorResponse,
  challenge: ArrayBuffer,
  auth: ArrayBuffer,
  type: string,
) {
  const client = JSON.parse(new TextDecoder().decode(response.clientDataJSON));
  const bytes = new Uint8Array(auth);
  const domain = new Uint8Array(
    await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(location.hostname),
    ),
  );
  if (
    client.type !== type ||
    client.origin !== location.origin ||
    client.crossOrigin ||
    client.challenge !== encode(challenge) ||
    bytes.length < 37 ||
    (bytes[32] & 5) !== 5 ||
    !domain.every((byte, i) => byte === bytes[i])
  )
    throw new Error("Unverified request");
}

export async function activate() {
  const challenge = random();
  const result = (await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: { name: "Personal demo · Local preview" },
      user: { id: random(), name: "Local demo", displayName: "Local demo" },
      pubKeyCredParams: [{ type: "public-key", alg: -7 }],
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        userVerification: "required",
        residentKey: "required",
      },
      timeout: 60000,
      attestation: "none",
    },
  })) as PublicKeyCredential | null;
  if (!result) throw new Error("Cancelled");
  const response = result.response as AuthenticatorAttestationResponse;
  await checkResponse(
    response,
    challenge.buffer,
    response.getAuthenticatorData(),
    "webauthn.create",
  );
  const publicKey = response.getPublicKey();
  if (!publicKey || response.getPublicKeyAlgorithm() !== -7)
    throw new Error("Unsupported platform");
  localStorage.setItem(
    key,
    JSON.stringify({ id: result.id, publicKey: encode(publicKey) }),
  );
}

export async function checkDevice() {
  const saved = JSON.parse(localStorage.getItem(key) || "null");
  const challenge = random();
  const result = (await navigator.credentials.get({
    publicKey: {
      challenge,
      userVerification: "required",
      timeout: 60000,
      allowCredentials: [
        { id: decode(saved.id), type: "public-key", transports: ["internal"] },
      ],
    },
  })) as PublicKeyCredential | null;
  if (!result || result.id !== saved.id) throw new Error("Cancelled");
  const response = result.response as AuthenticatorAssertionResponse;
  await checkResponse(
    response,
    challenge.buffer,
    response.authenticatorData,
    "webauthn.get",
  );
  const publicKey = await crypto.subtle.importKey(
    "spki",
    decode(saved.publicKey),
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["verify"],
  );
  const hash = new Uint8Array(
    await crypto.subtle.digest("SHA-256", response.clientDataJSON),
  );
  const data = new Uint8Array(
    response.authenticatorData.byteLength + hash.length,
  );
  data.set(new Uint8Array(response.authenticatorData));
  data.set(hash, response.authenticatorData.byteLength);
  const { p256 } = await import("@noble/curves/nist");
  const signature = p256.Signature.fromBytes(
    new Uint8Array(response.signature),
    "der",
  );
  if (
    !(await crypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" },
      publicKey,
      new Uint8Array(signature.toBytes("compact")),
      data,
    ))
  )
    throw new Error("Unverified signature");
}
