/**
 * Creates a stereo pan node with cross-browser safety.
 * Falls back to a plain unity `GainNode` (centered mono) on engines that do not
 * implement `StereoPannerNode` (older Safari), so audio never throws.
 */
export function createPanNode(ctx: AudioContext, pan: number): AudioNode {
  const clamped = Math.max(-1, Math.min(1, Number.isFinite(pan) ? pan : 0));
  if (typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner();
    panner.pan.value = clamped;
    return panner;
  }
  return ctx.createGain();
}
