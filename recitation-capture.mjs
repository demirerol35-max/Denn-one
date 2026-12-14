// One owner per attempt, including while a permission dialog or model load is pending.
// The pinned Tilawa runtime accepts a prepared stream, so we can stop a track even
// before listen() resolves and observe permission revocation without a second probe.
export class RecitationCapture {
  controller = new AbortController();
  get signal() { return this.controller.signal; }

  async load(create) {
    const engine = await create(this.signal);
    if (this.signal.aborted) {
      await engine.dispose();
      return false;
    }
    this.engine = engine;
    return true;
  }

  async listen(onInterrupted, devices = navigator.mediaDevices, Context = globalThis.AudioContext) {
    const stream = await devices.getUserMedia({
      audio: {channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false}
    });
    if (this.signal.aborted) {
      stream.getTracks().forEach(track => track.stop());
      return false;
    }
    this.stream = stream;
    const tracks = stream.getAudioTracks().filter(track => track.readyState === 'live');
    if (!tracks.length) throw new DOMException('No live track', 'NotFoundError');
    const interrupted = () => {
      if (!this.signal.aborted) onInterrupted();
    };
    for (const track of tracks) track.addEventListener('ended', interrupted, {once:true,signal:this.signal});
    this.context = new Context();
    const prepared = {
      context:this.context, stream:Promise.resolve(stream), release:() => this.releaseInput()
    };
    const mic = await this.engine.listen(this.session, {prepared, onError:interrupted});
    if (this.signal.aborted) {
      await mic.stop();
      return false;
    }
    this.mic = mic;
    return true;
  }

  releaseInput() {
    this.stream?.getTracks().forEach(track => {
      if (track.readyState !== 'ended') track.stop();
    });
    this.stream = null;
    if (this.context && this.context.state !== 'closed') this.context.close().catch(() => {});
    this.context = null;
  }

  close() {
    if (!this.closing) {
      this.controller.abort();
      this.closing = this.drain();
    }
    return this.closing;
  }

  async drain() {
    // Tilawa's stop flushes pending audio and ends the session. Keep the
    // subscriber attached until the last confirmed events have been delivered.
    let flushed = true;
    try {
      if (!this.mic) this.releaseInput();
      else await this.mic.stop();
    } catch { flushed = false; }
    this.releaseInput();
    try {
      if (!['ended','disposed'].includes(this.session?.state)) await this.session?.end();
    } catch { flushed = false; }
    try { this.unsubscribe?.(); } catch {}
    try { this.session?.dispose(); } catch {}
    try { await this.engine?.dispose(); } catch {}
    return flushed;
  }
}
