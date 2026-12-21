let audioCtx = null, bgmTimer = null, bgmStep = 0, bgmMode = "none", soundMuted = false;

function initAudio() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
}

function toggleMute() {
  soundMuted = !soundMuted;
  const btn = document.getElementById("btn-mute");
  if (btn) btn.textContent = soundMuted ? "🔇 消音" : "🔊 BGM";
  if (soundMuted) stopBgm();
  else if (gameState.running) startBgm(bgmMode);
}

function playPianoNote(freq, dur, vol = 0.065) {
  if (soundMuted || !audioCtx || !freq || freq <= 0) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(vol, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(gain); gain.connect(audioCtx.destination);
  osc.start(now); osc.stop(now + dur);
}

function playDrum(isKick) {
  if (soundMuted || !audioCtx) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  if (isKick) {
    osc.type = "sine";
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.11);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(now); osc.stop(now + 0.12);
  } else {
    osc.type = "square";
    osc.frequency.setValueAtTime(4200, now);
    gain.gain.setValueAtTime(0.014, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(now); osc.stop(now + 0.035);
  }
}

function playSe(kind) {
  if (soundMuted || !audioCtx) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  const cfg = {
    shot:  ["square", 880, 420, 0.04, 0.018],
    graze: ["sine", 1650, 2200, 0.03, 0.025],
    item:  ["sine", 1046, 1568, 0.08, 0.045],
    bomb:  ["sawtooth", 210, 52, 0.45, 0.13],
    hit:   ["sawtooth", 520, 65, 0.35, 0.14]
  }[kind];
  if (!cfg) return;
  osc.type = cfg[0];
  osc.frequency.setValueAtTime(cfg[1], now);
  osc.frequency.exponentialRampToValueAtTime(cfg[2], now + cfg[3]);
  gain.gain.setValueAtTime(cfg[4], now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + cfg[3]);
  osc.connect(gain); gain.connect(audioCtx.destination);
  osc.start(now); osc.stop(now + cfg[3]);
}

const PIANO_ARPEGGIOS = {
  stage: "587,698,880,1175,880,698,587,698,523,659,784,1046,784,659,523,659,466,587,698,932,698,587,466,587,440,554,659,880,659,554,440,554".split(",").map(Number),
  boss:  "659,784,988,1318,988,784,659,988,698,880,1046,1397,1046,880,698,1046,784,988,1175,1568,1175,988,784,1175,659,831,988,1318,988,831,659,831".split(",").map(Number),
  vs:    "523,659,784,1046,784,659,784,1046,494,622,740,988,740,622,740,988,440,523,659,880,659,523,659,880,494,587,784,988,784,587,784,988".split(",").map(Number)
};

function startBgm(mode) {
  initAudio();
  bgmMode = mode;
  stopBgm();
  if (soundMuted || mode === "none") return;
  bgmStep = 0;
  bgmTimer = setInterval(() => {
    if (!gameState.running || soundMuted) return;
    const notes = PIANO_ARPEGGIOS[bgmMode] || PIANO_ARPEGGIOS.stage;
    const freq = notes.at(bgmStep % notes.length);
    playPianoNote(freq, 0.16, 0.06);
    if (bgmStep % 4 === 0) { playPianoNote(freq / 4, 0.28, 0.08); playDrum(true); }
    else if (bgmStep % 2 === 0) playDrum(false);
    bgmStep++;
  }, mode === "boss" ? 95 : 110);
}

function stopBgm() {
  if (bgmTimer) clearInterval(bgmTimer);
  bgmTimer = null;
}
