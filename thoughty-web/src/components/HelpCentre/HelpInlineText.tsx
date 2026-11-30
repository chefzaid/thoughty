import { Fragment } from 'react';

const MARKS = /(\*\*[^*]+\*\*|`[^`]+`)/;

/** A help sentence with its app labels in bold (`**Save**`) and its keys and typed text as code (`` `Ctrl+N` ``). */
function HelpInlineText({ text }: Readonly<{ text: string }>) {
  return (
    <>
      {text.split(MARKS).map((part, index) => {
        // The parts at odd places are the marks the split kept
        if (index % 2 === 0) return <Fragment key={index}>{part}</Fragment>;
        return part.startsWith('**')
          ? <strong key={index}>{part.slice(2, -2)}</strong>
          : <code key={index}>{part.slice(1, -1)}</code>;
      })}
    </>
  );
}

export default HelpInlineText;
