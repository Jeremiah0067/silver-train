# Speech Pipeline Test (Netlify deployment)

Record your voice -> Deepgram transcribes it -> Fish Audio speaks the text
back in a clear voice -> you see the transcript, hear the result, and see
exactly how long each step took.

This version is built to deploy on **Netlify**, using Netlify Functions
(serverless) instead of a standalone Express server -- a good fit here since
this app is just single upload-and-respond requests, no persistent
connections needed.

## Where to get each API key

### Deepgram (speech-to-text)
1. Go to deepgram.com -> Sign up (no credit card required)
2. You get **$200 in free credit** automatically
3. Dashboard -> **API Keys** -> create one -> copy it
4. This is `DEEPGRAM_API_KEY`

### Fish Audio (text-to-speech)
1. Log into your existing Fish Audio account
2. Go to the **API** / **Developer** section -> create a key -> copy it
3. This is `FISHAUDIO_API_KEY`
4. Optional: grab a voice's ID from their library for `FISHAUDIO_VOICE_ID` --
   leave blank to use the default voice

## Deploying to Netlify

1. Push this whole folder to a GitHub repo (structure matters -- see below)
2. Go to netlify.com -> **Add new site** -> **Import an existing project**
3. Pick your repo. Netlify should auto-detect `netlify.toml` and set the
   right build settings, but confirm:
   - **Publish directory**: `public`
   - **Functions directory**: `netlify/functions` (auto-set from `netlify.toml`)
4. Click **Deploy**

## Setting the API keys on Netlify (important -- do NOT put these in your code)

1. Once your site exists, go to **Site configuration** -> **Environment variables**
2. Add:
   - `DEEPGRAM_API_KEY` -> paste your Deepgram key
   - `FISHAUDIO_API_KEY` -> paste your Fish Audio key
   - `FISHAUDIO_VOICE_ID` -> optional, leave out if not using a specific voice
3. Save
4. Go to **Deploys** -> trigger a new deploy (environment variables only take
   effect on the next build/deploy, not instantly)

Netlify Functions read these automatically via `process.env` in
`netlify/functions/process.js` -- nothing in the frontend code ever sees or
sends these keys, so they stay private.

## File structure that needs to end up on GitHub

```
netlify.toml
package.json
netlify/functions/process.js
public/index.html
public/app.js
public/styles.css
.env.example        (reference only -- real keys go in Netlify's dashboard, never this file)
.gitignore
```

If uploading file-by-file on GitHub's web UI (no computer available), type
the full path into "Create new file" for each one, e.g. typing
`netlify/functions/process.js` as the filename automatically creates both
folders for you.

## Testing once deployed

1. Open your Netlify site URL (works on phone or desktop browser)
2. Tap/click **Start Recording**, speak, tap **Stop Recording**
3. Wait a moment -- it uploads, transcribes, and synthesizes
4. Check:
   - **Transcript** -- did it understand you correctly? Test this
     deliberately with speech that isn't perfectly clear, not just your own
     normal voice, since that's the real thing worth validating
   - **Converted Speech** -- press play, does it sound natural?
   - **Timing table** -- transcription and synthesis should each be well
     under 1 second for a short clip

## What this does NOT test yet
- Real phone call integration -- this is purely testing the AI pipeline's
  speed and accuracy in isolation, no Twilio/Telnyx involved
- Streaming/live behavior -- this uploads a full recording and waits, rather
  than transcribing continuously; a live phone version would use Deepgram's
  streaming WebSocket instead, which is faster still
