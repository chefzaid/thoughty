import { usePageMeta } from '../../hooks/usePageMeta';

/** Sets the browser title and search description of the help page it is rendered in. */
function HelpPageMeta({ title, description }: Readonly<{ title: string; description: string }>) {
  usePageMeta(title, description);
  return null;
}

export default HelpPageMeta;
