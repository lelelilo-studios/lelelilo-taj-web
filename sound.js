class Place extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const { module, seed } = options.processorOptions;
    this.walk = new WebAssembly.Instance(module, {}).exports;
    this.walk.start(sampleRate, seed);
    this.port.onmessage = e => { new Float32Array(this.walk.memory.buffer, this.walk.told(), e.data.length).set(e.data); };
  }
  process(_, [out]) {
    const n = out[0].length, at = this.walk.next();
    const block = new Float32Array(this.walk.memory.buffer, at, 2 * n);
    out[0].set(block.subarray(0, n));
    out[1]?.set(block.subarray(n));
    return true;
  }
}
registerProcessor('place', Place);
