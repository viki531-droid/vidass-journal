const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");

let sentPrompt;
let modelConfig;
class HttpsError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}
class FakeAI {
  getGenerativeModel(config) {
    modelConfig = config;
    return {
      generateContent: async (prompt) => {
        sentPrompt = prompt;
        return { response: { text: () => "הילד לקח את הכדור." } };
      },
    };
  }
}
const originalLoad = Module._load;
let handler;
try {
  Module._load = function (request, parent, isMain) {
    if (request === "firebase-functions/v2/https") {
      return { onCall: (options, callback) => callback, HttpsError };
    }
    if (request === "firebase-functions/params") {
      return {
        defineSecret: () => ({ value: () => "test-secret" }),
        defineString: () => ({ value: () => "test-model" }),
      };
    }
    if (request === "@google/generative-ai") return { GoogleGenerativeAI: FakeAI };
    return originalLoad.call(this, request, parent, isMain);
  };
  handler = require("../index").analyzeVidassObservation;
} finally {
  Module._load = originalLoad;
}

const request = () => ({
  auth: { token: { role: "educator" } },
  data: {
    observation: "הילד לקח את הכדור. דוא״ל test@example.com טלפון 050-1234567.",
    ageGroup: "mixed",
    topic: "general",
    privacyConfirmed: true,
  },
});

test("requires authentication, an authorized role and manual privacy confirmation", async () => {
  const unauthenticated = request();
  unauthenticated.auth = null;
  await assert.rejects(handler(unauthenticated), { code: "unauthenticated" });
  const unauthorized = request();
  unauthorized.auth.token.role = "other";
  await assert.rejects(handler(unauthorized), { code: "permission-denied" });
  const unconfirmed = request();
  unconfirmed.data.privacyConfirmed = false;
  await assert.rejects(handler(unconfirmed), { code: "failed-precondition" });
});

test("uses local knowledge and filters identifiable patterns without deleting observed actions", async () => {
  const result = await handler(request());
  assert.match(modelConfig.systemInstruction, /הורוביץ־קראוס/);
  assert.match(modelConfig.systemInstruction, /שותפות עם משפחות/);
  assert.match(sentPrompt, /הילד לקח את הכדור/);
  assert.doesNotMatch(sentPrompt, /test@example\.com|050-1234567/);
  assert.equal(result.analysis, "הילד לקח את הכדור.");
  assert.equal(result.privacyMode, "manual-review-and-limited-redaction");
});

test("rejects unrecognized metadata before invoking the model", async () => {
  const invalid = request();
  invalid.data.topic = "unexpected";
  sentPrompt = undefined;
  await assert.rejects(handler(invalid), { code: "invalid-argument" });
  assert.equal(sentPrompt, undefined);
});
