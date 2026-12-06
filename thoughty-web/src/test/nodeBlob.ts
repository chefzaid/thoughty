/**
 * The runtime's own Blob (the one `fetch` answers with), which streams and reads as text as browsers' do; jsdom's
 * cannot. Tests that read files through the ZIP reader or `File.text()` use it.
 */
export async function nodeBlobClass(): Promise<typeof Blob> {
  return (await new Response('').blob()).constructor as typeof Blob;
}
