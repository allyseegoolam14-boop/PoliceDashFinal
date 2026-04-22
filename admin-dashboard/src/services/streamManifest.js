import { streamingApi } from './api';

export async function createStreamManifestUrl(streamId) {
  if (!streamId) {
    throw new Error('A stream id is required to build a manifest URL.');
  }

  const response = await streamingApi.getManifestText(streamId);
  const manifestText = typeof response.data === 'string' ? response.data : '';
  const manifestBlob = new Blob([manifestText], {
    type: 'application/vnd.apple.mpegurl',
  });

  return URL.createObjectURL(manifestBlob);
}

export function revokeStreamManifestUrl(url) {
  if (url) {
    URL.revokeObjectURL(url);
  }
}
