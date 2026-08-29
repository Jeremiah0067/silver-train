const fetch = require('node-fetch');
const multipart = require('lambda-multipart-parser');

const DEEPGRAM_API_KEY = process.env.DEEPGRAM_API_KEY;
const FISHAUDIO_API_KEY = process.env.FISHAUDIO_API_KEY;
const FISHAUDIO_VOICE_ID = process.env.FISHAUDIO_VOICE_ID;

async function transcribeAudio(buffer, mimetype) {
  const resp = await fetch(
    'https://api.deepgram.com/v1/listen?model=nova-3&smart_format=true',
    {
      method: 'POST',
      headers: {
        Authorization: `Token ${DEEPGRAM_API_KEY}`,
        'Content-Type': mimetype || 'audio/webm',
      },
      body: buffer,
    }
  );
  const data = await resp.json();
  if (!resp.ok) {
    throw new Error(`Deepgram error ${resp.status}: ${JSON.stringify(data)}`);
  }
  return data.results?.channels?.[0]?.alternatives?.[0]?.transcript || '';
}

async function synthesizeSpeech(text) {
  const body = { text };
  if (FISHAUDIO_VOICE_ID) body.reference_id = FISHAUDIO_VOICE_ID;

  const resp = await fetch('https://api.fish.audio/v1/tts', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${FISHAUDIO_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Fish Audio error ${resp.status}: ${errText}`);
  }
  return Buffer.from(await resp.arrayBuffer());
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  const timings = {};
  const t0 = Date.now();

  try {
    const parsed = await multipart.parse(event);
    const audioFile = parsed.files?.[0];
    if (!audioFile) {
      return { statusCode: 400, body: JSON.stringify({ error: 'no audio file uploaded' }) };
    }

    const sttStart = Date.now();
    const transcript = await transcribeAudio(audioFile.content, audioFile.contentType);
    timings.transcriptionMs = Date.now() - sttStart;

    if (!transcript.trim()) {
      return {
        statusCode: 422,
        body: JSON.stringify({
          error: 'Could not transcribe any speech from that recording. Try again, speaking clearly.',
          timings,
        }),
      };
    }

    const ttsStart = Date.now();
    const audioBuffer = await synthesizeSpeech(transcript);
    timings.synthesisMs = Date.now() - ttsStart;
    timings.totalMs = Date.now() - t0;

    return {
      statusCode: 200,
      body: JSON.stringify({
        transcript,
        timings,
        audioBase64: audioBuffer.toString('base64'),
      }),
    };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, body: JSON.stringify({ error: err.message, timings }) };
  }
};
