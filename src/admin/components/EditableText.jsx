import { useRef, useEffect } from "react";
import { useAdmin } from "../AdminContext";

/**
 * Props:
 *  id         - dot-path into content (e.g. "studio.manifesto")
 *  tag        - HTML tag to render when not editing ("p", "h2", "span", ...)
 *  className  - forwarded class
 *  multiline  - if true, use a textarea when editing
 *  children   - fallback content if getField(id) is undefined
 *  style      - forwarded style
 */
export default function EditableText({
  id,
  tag: Tag = "span",
  className,
  multiline = false,
  children,
  style,
  ...rest
}) {
  const { isEditing, getField, updateField } = useAdmin();
  const value = getField(id) ?? children ?? "";
  const editRef = useRef(null);

  // Sync contentEditable text when external value changes (e.g. discard)
  useEffect(() => {
    if (isEditing && editRef.current && !multiline) {
      if (editRef.current.textContent !== String(value)) {
        editRef.current.textContent = String(value);
      }
    }
  }, [isEditing, value, multiline]);

  if (!isEditing) {
    return (
      <Tag className={className} style={style} {...rest}>
        {value}
      </Tag>
    );
  }

  if (multiline) {
    return (
      <span
        style={{
          position: "relative",
          display: "block",
        }}
        className={className ? `${className} editable-wrap` : "editable-wrap"}
      >
        <textarea
          defaultValue={String(value)}
          onBlur={(e) => updateField(id, e.target.value)}
          style={{
            width: "100%",
            boxSizing: "border-box",
            background: "rgba(192, 57, 43, 0.06)",
            border: "1.5px dashed rgba(192, 57, 43, 0.5)",
            borderRadius: "3px",
            color: "inherit",
            fontFamily: "inherit",
            fontSize: "inherit",
            lineHeight: "inherit",
            padding: "4px 28px 4px 6px",
            resize: "vertical",
            outline: "none",
            minHeight: "80px",
            ...style,
          }}
        />
        <span
          style={{
            position: "absolute",
            top: "6px",
            right: "6px",
            fontSize: "12px",
            opacity: 0.5,
            pointerEvents: "none",
            userSelect: "none",
          }}
          title="Champ éditable"
        >
          ✏
        </span>
      </span>
    );
  }

  return (
    <Tag
      ref={editRef}
      className={className ? `${className} editable-field` : "editable-field"}
      contentEditable
      suppressContentEditableWarning
      onBlur={(e) => updateField(id, e.currentTarget.textContent)}
      style={{
        outline: "none",
        borderBottom: "1.5px dashed rgba(192, 57, 43, 0.5)",
        background: "rgba(192, 57, 43, 0.04)",
        borderRadius: "2px",
        padding: "1px 4px",
        cursor: "text",
        position: "relative",
        ...style,
      }}
      {...rest}
    >
      {value}
    </Tag>
  );
}
