type Sample = { file: string; gain: number };

const samples = {
  start: { file: "start", gain: 0.32 },
  pelletA: { file: "pellet-a", gain: 0.22 },
  pelletB: { file: "pellet-b", gain: 0.22 },
  power: { file: "power", gain: 0.37 },
  capture: { file: "capture", gain: 0.38 },
  hit: { file: "hit", gain: 0.37 },
  over: { file: "game-over", gain: 0.37 },
  clear: { file: "clear", gain: 0.37 },
} satisfies Record<string, Sample>;

type SampleName = keyof typeof samples;
export type ArcadeCue = Exclude<SampleName, "pelletA" | "pelletB"> | "pellet";

export class ArcadeAudio {
  private readonly context = new AudioContext();
  private readonly volume = this.context.createGain();
  private readonly voices = new Set<AudioBufferSourceNode>();
  private readonly buffers = new Map<SampleName, AudioBuffer>();
  private readonly loading: Promise<void[]>;
  private firstPellet = true;
  private muted = false;

  constructor() {
    this.volume.connect(this.context.destination);
    const names = Object.keys(samples) as SampleName[];
    this.loading = Promise.all(
      names.map(async (name) => {
        try {
          const url =
            import.meta.env.BASE_URL +
            "assets/arcade-audio/" +
            samples[name].file +
            ".wav";
          const response = await fetch(url);
          if (!response.ok) return;
          const buffer = await this.context.decodeAudioData(
            await response.arrayBuffer(),
          );
          if (this.context.state !== "closed") this.buffers.set(name, buffer);
        } catch {
          // A missing or unsupported clip should never interrupt play.
        }
      }),
    );
  }

  async resume() {
    if (this.context.state !== "running") await this.context.resume();
    await this.loading;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    this.volume.gain.setValueAtTime(muted ? 0 : 1, this.context.currentTime);
    if (muted) this.silence();
  }

  silence() {
    for (const voice of this.voices) voice.stop();
    this.voices.clear();
  }

  async close() {
    this.silence();
    await this.context.close();
  }

  play(cue: ArcadeCue) {
    if (this.muted || this.context.state !== "running") return;
    const name =
      cue === "pellet" ? (this.firstPellet ? "pelletA" : "pelletB") : cue;
    if (cue === "start") this.firstPellet = true;
    if (cue === "pellet") this.firstPellet = !this.firstPellet;
    const buffer = this.buffers.get(name);
    if (!buffer) return;

    const voice = this.context.createBufferSource();
    const level = this.context.createGain();
    voice.buffer = buffer;
    level.gain.value = samples[name].gain;
    voice.connect(level);
    level.connect(this.volume);
    this.voices.add(voice);
    voice.onended = () => {
      this.voices.delete(voice);
      voice.disconnect();
      level.disconnect();
    };
    voice.start();
  }
}
