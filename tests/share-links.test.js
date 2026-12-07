import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import createShareLink from "../api/create-share-link.js";
import openShare from "../api/open-share.js";
import {
  hashPasscode,
  hashShareToken,
  verifyPasscode
} from "../api/share-utils.js";

const originalFetch = global.fetch;
const originalEnv = {
  SUPABASE_URL: process.env.SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  PUBLIC_SITE_URL: process.env.PUBLIC_SITE_URL
};

afterEach(() => {
  global.fetch = originalFetch;
  Object.entries(originalEnv).forEach(([key, value]) => {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  });
});

function configureEnvironment() {
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-key";
  process.env.PUBLIC_SITE_URL = "https://nossavez.vercel.app/";
}

function response(statusCode, body) {
  return {
    ok: statusCode >= 200 && statusCode < 300,
    status: statusCode,
    json: async () => body
  };
}

function mockResponse() {
  return {
    headers: {},
    statusCode: 0,
    body: null,
    setHeader(name, value) {
      this.headers[name] = value;
    },
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
}

test("creates a QR share link for the paid owner and stores only passcode hashes", async () => {
  configureEnvironment();
  const requests = [];
  global.fetch = async (url, options = {}) => {
    requests.push({ url: String(url), options });
    if (String(url).includes("/rest/v1/drafts?")) {
      return response(200, [{
        is_paid: true,
        msisdn: "+258841234567",
        draft: { slug: "ana-joao", heroTitle: "Our story" }
      }]);
    }
    return response(201, [{ slug: "ana-joao" }]);
  };

  const res = mockResponse();
  await createShareLink({
    method: "POST",
    body: { slug: "Ana & Joao", phone: "841234567" }
  }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.ok, true);
  assert.match(res.body.shareUrl, /^https:\/\/nossavez\.vercel\.app\/\?s=[A-Za-z0-9_-]{43}$/);
  assert.match(res.body.qrCode, /^data:image\/png;base64,/);
  assert.equal(res.body.passcode.length, 12);
  const savedShare = JSON.parse(requests[1].options.body);
  assert.equal(savedShare.slug, "ana-joao");
  assert.equal("passcode" in savedShare, false);
  assert.notEqual(savedShare.passcode_hash, res.body.passcode);
  assert.equal(await verifyPasscode(
    res.body.passcode,
    savedShare.passcode_salt,
    savedShare.passcode_hash
  ), true);
});

test("does not create partner links for an unpaid page", async () => {
  configureEnvironment();
  let requests = 0;
  global.fetch = async () => {
    requests += 1;
    return response(200, [{
      is_paid: false,
      msisdn: "+258841234567",
      draft: { slug: "ana-joao" }
    }]);
  };

  const res = mockResponse();
  await createShareLink({
    method: "POST",
    body: { slug: "ana-joao", phone: "841234567" }
  }, res);

  assert.equal(res.statusCode, 403);
  assert.equal(res.body.ok, false);
  assert.equal(requests, 1);
});

test("rejects partner preview access with an incorrect passcode without reading the draft", async () => {
  configureEnvironment();
  const token = "A".repeat(43);
  const salt = "ab".repeat(16);
  const passcode = "correct horse battery";
  const savedHash = await hashPasscode(passcode, salt);
  let requests = 0;
  global.fetch = async () => {
    requests += 1;
    return response(200, [{
      slug: "ana-joao",
      passcode_salt: salt,
      passcode_hash: savedHash
    }]);
  };

  const res = mockResponse();
  await openShare({ method: "POST", body: { token, passcode: "wrong passcode" } }, res);

  assert.equal(res.statusCode, 403);
  assert.equal(res.body.ok, false);
  assert.equal(requests, 1);
});

test("returns a sanitized paid draft to a partner with the right passcode", async () => {
  configureEnvironment();
  const token = "B".repeat(43);
  const salt = "cd".repeat(16);
  const passcode = "shared-code-123";
  const savedHash = await hashPasscode(passcode, salt);
  const requests = [];
  global.fetch = async (url) => {
    requests.push(String(url));
    if (String(url).includes("/draft_shares?")) {
      return response(200, [{
        slug: "ana-joao",
        passcode_salt: salt,
        passcode_hash: savedHash
      }]);
    }
    return response(200, [{
      is_paid: true,
      draft: {
        slug: "ana-joao",
        heroTitle: "Our story",
        favorite_1_image: "data:image/jpeg;base64,abc",
        reminderEmail1: "private@example.com",
        pinHash: "private-pin-hash",
        paymentPhone: "+258841234567"
      }
    }]);
  };

  const res = mockResponse();
  await openShare({ method: "POST", body: { token, passcode } }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.draft.heroTitle, "Our story");
  assert.equal(res.body.draft.favorite_1_image, "data:image/jpeg;base64,abc");
  assert.equal("reminderEmail1" in res.body.draft, false);
  assert.equal("pinHash" in res.body.draft, false);
  assert.equal("paymentPhone" in res.body.draft, false);
  assert.equal(requests.length, 2);
  assert.match(requests[0], new RegExp(hashShareToken(token)));
});
