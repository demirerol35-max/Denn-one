// Replay the public Tilawa event contract; never tests speech-model accuracy.
module.exports = `
export async function createTilawa() {
  const state = window.tilawaFixture;
  state.created++;
  if (state.failLoad) throw Error('load');
  if (state.delayCreate) await new Promise(resolve => { state.releaseCreate = resolve; });
  return {
    startMemorization(passage) { state.passage = passage; return makeSession(); },
    startFreeRecitation() { state.passage = null; return makeSession(); },
    async listen(session,{onLevel}) {
      state.level=onLevel;
      if(state.delayListen) await new Promise(resolve=>{state.releaseListen=resolve;});
      if(state.failListen)throw Error('listen');
      state.listening = true;
      return { async stop() { state.listening = false; state.stopped++; } };
    },
    async dispose() { state.disposed++; }
  };
}
function makeSession() {
  const state = window.tilawaFixture;
  return {
    subscribe(fn) { state.emit = fn; return () => {}; },
    async pushAudio(samples,rate) { state.nativeFrames=(state.nativeFrames||0)+1; state.nativeRate=rate; state.nativeFirst=samples[0]; if(state.nativeEvent){state.emit(state.nativeEvent);state.nativeEvent=null;} },
    async end() { for (const event of state.finalEvents) state.emit(event); state.ended++; },
    dispose() {}, onEnded() { return () => {}; }
  };
}
`;
