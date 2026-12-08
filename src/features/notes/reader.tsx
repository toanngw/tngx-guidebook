import type { ReactNode } from "react";
import Image from "next/image";
import { safeLink, type NoteDocument, type NoteNode } from "./content";

function render(
  node: NoteNode,
  key: number,
  images: Record<string, string>,
): ReactNode {
  const children = node.content?.map((child, i) => render(child, i, images));
  switch (node.type) {
    case "doc":
      return children;
    case "text": {
      const marked = node.marks?.reduce<ReactNode>((text, mark) => {
        switch (mark.type) {
          case "bold":
            return <strong>{text}</strong>;
          case "italic":
            return <em>{text}</em>;
          case "underline":
            return <u>{text}</u>;
          case "link": {
            const href = mark.attrs?.href;
            return typeof href === "string" && safeLink(href) ? (
              <a href={href} rel="noopener noreferrer">
                {text}
              </a>
            ) : (
              text
            );
          }
          default:
            return text;
        }
      }, node.text);
      return <span key={key}>{marked ?? node.text}</span>;
    }
    case "paragraph":
      return <p key={key}>{children?.length ? children : <br />}</p>;
    case "heading": {
      const Heading =
        node.attrs?.level === 4 ? "h4" : node.attrs?.level === 3 ? "h3" : "h2";
      return <Heading key={key}>{children}</Heading>;
    }
    case "horizontalRule":
      return <hr key={key} />;
    case "hardBreak":
      return <br key={key} />;
    case "blockquote":
      return <blockquote key={key}>{children}</blockquote>;
    case "bulletList":
      return <ul key={key}>{children}</ul>;
    case "orderedList":
      return (
        <ol
          key={key}
          start={
            typeof node.attrs?.start === "number" ? node.attrs.start : undefined
          }
        >
          {children}
        </ol>
      );
    case "listItem":
      return <li key={key}>{children}</li>;
    case "taskList":
      return (
        <ul key={key} data-type="taskList">
          {children}
        </ul>
      );
    case "taskItem":
      return (
        <li key={key} data-type="taskItem">
          <input
            type="checkbox"
            checked={node.attrs?.checked === true}
            disabled
            aria-label={
              node.attrs?.checked === true
                ? "Completed task"
                : "Incomplete task"
            }
          />
          <div>{children}</div>
        </li>
      );
    case "table":
      return (
        <div
          key={key}
          className="tableWrapper"
          tabIndex={0}
          role="region"
          aria-label="Note table"
        >
          <table>
            <tbody>{children}</tbody>
          </table>
        </div>
      );
    case "tableRow":
      return <tr key={key}>{children}</tr>;
    case "tableCell":
    case "tableHeader": {
      const Cell = node.type === "tableHeader" ? "th" : "td";
      return (
        <Cell
          key={key}
          colSpan={
            typeof node.attrs?.colspan === "number" ? node.attrs.colspan : 1
          }
          rowSpan={
            typeof node.attrs?.rowspan === "number" ? node.attrs.rowspan : 1
          }
          style={{
            textAlign:
              node.attrs?.align === "left" ||
              node.attrs?.align === "center" ||
              node.attrs?.align === "right"
                ? node.attrs.align
                : undefined,
          }}
        >
          {children}
        </Cell>
      );
    }
    case "image": {
      const path = node.attrs?.path;
      const src = typeof path === "string" ? images[path] : undefined;
      const alt = typeof node.attrs?.alt === "string" ? node.attrs.alt : "";
      return src ? (
        <Image
          key={key}
          src={src}
          alt={alt}
          width={900}
          height={600}
          unoptimized
          referrerPolicy="no-referrer"
          className="note-reader-image"
        />
      ) : (
        <p key={key} className="note-missing-image">
          {alt ? `Image unavailable: ${alt}` : "Image unavailable"}
        </p>
      );
    }
    default:
      return null;
  }
}

export function NoteContent({
  doc,
  images,
}: {
  doc: NoteDocument;
  images: Record<string, string>;
}) {
  return (
    <div className="reading-copy note-content">{render(doc, 0, images)}</div>
  );
}
