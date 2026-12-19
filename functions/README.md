# VIDASS Cloud Function

## Purpose

`analyzeVidassObservation` is an authenticated Firebase callable function for Gemini analysis.
The function does not receive the HTML API key and does not store the observation in Firestore.

## Required Firebase setup

1. Use a Firebase project owned by the institution.
2. Enable Authentication and require custom claims for each authorized user:

```text
role: educator | coordinator | admin
```

3. Set the Gemini API key as a Firebase Secret:

```text
firebase functions:secrets:set GEMINI_API_KEY
```

4. Choose a currently available Gemini model approved by the institution.
   Copy `.env.example` to `.env.<firebase-project-id>` beside `package.json`,
   then replace the placeholder:

```text
GEMINI_MODEL=<active-model-id>
```

There is no model default. The former `gemini-2.0-flash` model is shut down.

## Local knowledge

The Firebase predeploy hook runs `npm run prepare-knowledge`. It reads the
local theorist, topic and education files and creates
`functions/generated/knowledge.json` for the deployed function. Entries
marked as requiring source verification are excluded from the bibliography.
Run the same command before starting the Functions emulator or running the
function locally. The `serve` and `test` npm scripts prepare it automatically.
Re-deploy after changing the local knowledge files.

## Privacy

- User authentication is mandatory.
- The function accepts only role values `educator`, `coordinator`, or `admin`.
- The client requires an explicit manual review and confirmation before sending
  the text to Firebase. Simple pattern filtering is only an additional safeguard:
  it cannot reliably identify names, addresses, context or other identifiers.
- Firebase and Gemini are external Google services. Obtain institutional
  approval and review provider terms, residency, retention and access controls
  before using any real observations. The function is not a private-cloud
  guarantee or a substitute for a privacy review.
- Observation text is not written to Firestore by this function.
- Role checks do not replace Firebase App Check, quotas and other abuse controls.

## Deploy

From the application directory containing `firebase.json`:

```text
firebase deploy --only functions
```

First configure Firebase Authentication, the authorized web domain, the
client's Firebase web configuration, the required custom claims, billing and
the secret. Never put the Gemini API key in the HTML or in `.env` files.
Without a configured project, credentials and an active model, deployment and
a live end-to-end test cannot be completed.
