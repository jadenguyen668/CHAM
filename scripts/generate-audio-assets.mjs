import { Buffer } from "node:buffer";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const outputDirectory = resolve(scriptDirectory, "../apps/client/public/audio");
const sampleRate = 22_050;

const createTouchSound = ({ frequency, duration, seed, softness }) => {
  const sampleCount = Math.floor(sampleRate * duration);
  const dataSize = sampleCount * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);

  let noiseState = seed;
  for (let index = 0; index < sampleCount; index += 1) {
    const time = index / sampleRate;
    const progress = index / sampleCount;
    const envelope = Math.exp(-progress * (5.5 + softness * 3));
    const attack = Math.min(1, progress * 45);
    noiseState = (noiseState * 1_664_525 + 1_013_904_223) >>> 0;
    const noise = (noiseState / 0xffffffff) * 2 - 1;
    const tone =
      Math.sin(Math.PI * 2 * frequency * time) * 0.64 +
      Math.sin(Math.PI * 2 * frequency * 1.52 * time) * 0.2;
    const sample =
      (tone * (0.92 - softness * 0.12) + noise * 0.1 * softness) *
      envelope *
      attack;
    buffer.writeInt16LE(
      Math.round(Math.max(-1, Math.min(1, sample)) * 21_000),
      44 + index * 2,
    );
  }

  return buffer;
};

const sounds = [
  {
    filename: "touch-soft.wav",
    frequency: 235,
    duration: 0.11,
    seed: 11,
    softness: 0.9,
  },
  {
    filename: "touch-medium.wav",
    frequency: 168,
    duration: 0.14,
    seed: 23,
    softness: 0.62,
  },
  {
    filename: "touch-deep.wav",
    frequency: 112,
    duration: 0.18,
    seed: 37,
    softness: 0.42,
  },
];

mkdirSync(outputDirectory, { recursive: true });

for (const sound of sounds) {
  writeFileSync(
    resolve(outputDirectory, sound.filename),
    createTouchSound(sound),
  );
}
