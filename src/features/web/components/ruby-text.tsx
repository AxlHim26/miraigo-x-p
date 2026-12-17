import * as React from "react";

import { parseRuby } from "@/features/practice/utils/ruby";
import { cn } from "@/features/web/styles/cn";

const jp = "font-['Noto_Sans_JP',sans-serif]";

/** Japanese text with furigana written as 漢字《かんじ》, shown with <ruby>. */
export function Ruby({ text, className }: { text: string; className?: string }) {
  return (
    <span lang="ja" className={cn(jp, "[&_rt]:text-[0.5em] [&_rt]:font-normal [&_rt]:text-slate-500", className)}>
      {parseRuby(text).map((piece, index) =>
        piece.text === "\n" ? (
          <br key={index} />
        ) : piece.reading ? (
          <ruby key={index}>
            {piece.text}
            <rt>{piece.reading}</rt>
          </ruby>
        ) : (
          <React.Fragment key={index}>{piece.text}</React.Fragment>
        ),
      )}
    </span>
  );
}
