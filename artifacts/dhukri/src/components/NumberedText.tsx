import { Fragment } from 'react';

export function NumberedText({ text }: { text: string }) {
  const westernText = text.replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
  const parts = westernText.split(/(\d+(?:[,.]\d+)*)/g);

  return (
    <>
      {parts.map((part, index) =>
        /^\d/.test(part) ? (
          <span dir="ltr" key={`${index}-${part}`}>
            {part}
          </span>
        ) : (
          <Fragment key={`${index}-${part}`}>{part}</Fragment>
        ),
      )}
    </>
  );
}
