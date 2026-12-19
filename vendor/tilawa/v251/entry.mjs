import {createTilawa as loadTilawa, cacheStorage} from '@tilawa/core/web';
// No caller option can turn on telemetry or silently select older models.
// Tilawa's SDK may fall back to tracker-only if its optional verifier fails.
export async function createNoorTilawa({signal,onProgress}={}) {
  const engine=await loadTilawa({
    models:'v3',tier:'lite',providers:['wasm'],threads:1,
    telemetry:false,recordEvidence:false,signal,onProgress,
    assetBase:new URL('./assets/',import.meta.url).href,
    wasmPaths:new URL('./runtime/',import.meta.url).href,
    storage:cacheStorage('noor-tilawa-v251-models')
  });
  if(engine.model.id!=='tilawa-v3-lite-c16-l256-int8' ||
     engine.model.sha256!=='532f6195f75e4801ce4f99797de891debc5dc6bde27d9cfc4d9a8ab87409533a' ||
     engine.model.wordVerifier?.id!=='tilawa-v5-word-microscope-int8' ||
     engine.model.wordVerifier.sha256!=='419d9d508b8898e015043e64611961d63cbcee956f963f965b62f63827058013'){
    await engine.dispose();
    throw Error('v3 tracker or v5 pronunciation verifier is not verified/loaded');
  }
  return engine;
}
export {createNoorTilawa as createTilawa};
