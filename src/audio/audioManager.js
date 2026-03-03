import * as THREE from "three";

const TRACKS = {
  1: {
    title: "Beethoven-inspired (Ramp)",
    url: "/assets/audio/music/ramp-beethoven.mp3",
  },
  2: {
    title: "Mozart-inspired (Collision)",
    url: "/assets/audio/music/collision-mozart.mp3",
  },
  3: {
    title: "Bach-inspired (Pendulum)",
    url: "/assets/audio/music/pendulum-bach.mp3",
  },
};

export function createAudioManager({ camera, enabled = true }) {
  const listener = new THREE.AudioListener();
  camera.add(listener);

  const state = {
    enabled,
    unlocked: false,
    stationIndex: 0,
    music: new Map(),
    currentMusic: null,
  };

  const ensureMusicElement = (index) => {
    if (state.music.has(index)) {
      return state.music.get(index);
    }

    const track = TRACKS[index];
    if (!track) {
      return null;
    }

    const audio = new Audio(track.url);
    audio.preload = "auto";
    audio.loop = true;
    audio.volume = 0.26;
    audio.crossOrigin = "anonymous";
    state.music.set(index, audio);
    return audio;
  };

  const resumeContext = async () => {
    if (!state.enabled) {
      return;
    }
    if (listener.context.state !== "running") {
      try {
        await listener.context.resume();
      } catch {
        return;
      }
    }
    state.unlocked = true;
  };

  const playPendingMusic = async () => {
    if (!state.enabled || !state.unlocked || state.stationIndex <= 0) {
      return;
    }

    const next = ensureMusicElement(state.stationIndex);
    if (!next) {
      return;
    }

    if (state.currentMusic && state.currentMusic !== next) {
      state.currentMusic.pause();
      state.currentMusic.currentTime = 0;
    }
    state.currentMusic = next;

    try {
      await next.play();
    } catch {
      // Ignore autoplay and decode failures; music is optional.
    }
  };

  const unlockHandler = async () => {
    await resumeContext();
    await playPendingMusic();
  };

  window.addEventListener("pointerdown", unlockHandler, { passive: true });
  window.addEventListener("keydown", unlockHandler, { passive: true });

  const playTone = (freq = 660, duration = 0.08, type = "sine", gain = 0.08) => {
    if (!state.enabled || !state.unlocked) {
      return;
    }
    const ctx = listener.context;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    amp.gain.setValueAtTime(0.0001, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration + 0.02);
  };

  const playSfx = (name) => {
    switch (name) {
      case "button":
        playTone(720, 0.06, "triangle", 0.06);
        break;
      case "release":
        playTone(540, 0.16, "sawtooth", 0.07);
        break;
      case "finish":
        playTone(980, 0.1, "sine", 0.08);
        break;
      case "grab":
        playTone(460, 0.08, "triangle", 0.06);
        break;
      case "snap":
        playTone(860, 0.08, "square", 0.07);
        break;
      default:
        playTone(640, 0.05, "triangle", 0.05);
    }
  };

  return {
    tracks: TRACKS,
    async setStationMusic(index) {
      state.stationIndex = index || 0;
      if (!state.enabled) {
        return;
      }
      if (index <= 0) {
        if (state.currentMusic) {
          state.currentMusic.pause();
          state.currentMusic.currentTime = 0;
          state.currentMusic = null;
        }
        return;
      }
      await playPendingMusic();
    },
    playSfx,
    async unlock() {
      await unlockHandler();
    },
    dispose() {
      window.removeEventListener("pointerdown", unlockHandler);
      window.removeEventListener("keydown", unlockHandler);
      if (state.currentMusic) {
        state.currentMusic.pause();
      }
      for (const audio of state.music.values()) {
        audio.pause();
      }
      camera.remove(listener);
    },
  };
}
