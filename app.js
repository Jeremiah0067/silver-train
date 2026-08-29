const recordBtn = document.getElementById('recordBtn');
const recordStatus = document.getElementById('recordStatus');
const results = document.getElementById('results');
const errorBox = document.getElementById('errorBox');
const transcriptText = document.getElementById('transcriptText');
const resultAudio = document.getElementById('resultAudio');
const sttTime = document.getElementById('sttTime');
const ttsTime = document.getElementById('ttsTime');
const totalTime = document.getElementById('totalTime');

let mediaRecorder = null;
let chunks = [];
let isRecording = false;

function showError(msg) {
  errorBox.textContent = msg;
  errorBox.classList.remove('hidden');
}

function clearError() {
  errorBox.classList.add('hidden');
  errorBox.textContent = '';
}

async function startRecording() {
  clearError();
  results.classList.add('hidden');

  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (err) {
    showError('Microphone permission denied.');
    return;
  }

  chunks = [];
  mediaRecorder = new MediaRecorder(stream);
  mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
  mediaRecorder.onstop = () => {
    stream.getTracks().forEach((t) => t.stop());
    const blob = new Blob(chunks, { type: 'audio/webm' });
    uploadRecording(blob);
  };

  mediaRecorder.start();
  isRecording = true;
  recordBtn.textContent = 'Stop Recording';
  recordBtn.classList.add('recording');
  recordStatus.textContent = 'Recording... speak now.';
}

function stopRecording() {
  if (mediaRecorder && isRecording) {
    mediaRecorder.stop();
    isRecording = false;
    recordBtn.textContent = 'Start Recording';
    recordBtn.classList.remove('recording');
    recordStatus.textContent = 'Processing...';
  }
}

async function uploadRecording(blob) {
  const formData = new FormData();
  formData.append('audio', blob, 'recording.webm');

  try {
    const resp = await fetch('/api/process', { method: 'POST', body: formData });
    const data = await resp.json();

    if (!resp.ok) {
      showError(data.error || 'Something went wrong processing that recording.');
      recordStatus.textContent = '';
      return;
    }

    transcriptText.textContent = data.transcript;
    resultAudio.src = `data:audio/mpeg;base64,${data.audioBase64}`;
    sttTime.textContent = `${data.timings.transcriptionMs} ms`;
    ttsTime.textContent = `${data.timings.synthesisMs} ms`;
    totalTime.textContent = `${data.timings.totalMs} ms`;

    results.classList.remove('hidden');
    recordStatus.textContent = 'Done.';
  } catch (err) {
    showError('Network error: ' + err.message);
    recordStatus.textContent = '';
  }
}

recordBtn.addEventListener('click', () => {
  if (isRecording) {
    stopRecording();
  } else {
    startRecording();
  }
});
