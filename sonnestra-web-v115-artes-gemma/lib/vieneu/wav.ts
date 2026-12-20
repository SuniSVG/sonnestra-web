/** Mã hoá WAV PCM 16-bit mono để xuất file. */

export function encodeWav(samples: Float32Array, sampleRate: number): Uint8Array {
  const dataBytes = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);
  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // kích thước khối fmt
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bit depth
  writeAscii(36, 'data');
  view.setUint32(40, dataBytes, true);

  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff), true);
  }
  return new Uint8Array(buffer);
}

/** Ghép nhiều đoạn âm thanh, chèn khoảng lặng (giây) giữa các đoạn. */
export function concatWithGaps(
  chunks: Float32Array[],
  gapsSeconds: number[],
  sampleRate: number,
): Float32Array {
  let total = 0;
  chunks.forEach((c, i) => {
    total += c.length;
    if (i < chunks.length - 1) total += Math.round((gapsSeconds[i] ?? 0) * sampleRate);
  });
  const out = new Float32Array(total);
  let offset = 0;
  chunks.forEach((c, i) => {
    out.set(c, offset);
    offset += c.length;
    if (i < chunks.length - 1) offset += Math.round((gapsSeconds[i] ?? 0) * sampleRate);
  });
  return out;
}
