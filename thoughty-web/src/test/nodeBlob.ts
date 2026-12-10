// @ts-expect-error the web app's types leave out Node.js's modules; the tests run in Node.js
import { Blob as NodeBufferBlob } from 'node:buffer';

/**
 * Node's own Blob, which streams and reads as text as browsers' do; jsdom's cannot. Tests that read files through
 * the ZIP reader or `File.text()` use it. Imported from `node:buffer`: the Blob a `Response` answers with is the
 * global one on some Node.js versions, which the jsdom environment replaces with its own.
 */
export async function nodeBlobClass(): Promise<typeof Blob> {
  return NodeBufferBlob as unknown as typeof Blob;
}
