import { useRef, useState } from "react";
import { useAdmin } from "../AdminContext";

/**
 * Props:
 *  id        - dot-path into content (e.g. "studio.team.0.img")
 *  type      - "image" | "video"
 *  className - forwarded class
 *  src       - fallback src
 *  alt       - alt text for images
 *  style     - forwarded style
 */
export default function EditableMedia({
  id,
  type = "image",
  className,
  src: fallbackSrc,
  alt = "",
  style,
  ...rest
}) {
  const { isEditing, getField, updateField, authHeader } = useAdmin();
  const fileRef = useRef(null);
  const [progress, setProgress] = useState(null); // null | "uploading" | "done" | "error"
  const [errorMsg, setErrorMsg] = useState("");

  const src = getField(id) ?? fallbackSrc ?? "";

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setProgress("uploading");
    setErrorMsg("");

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/content/upload", {
        method: "POST",
        headers: authHeader,
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      updateField(id, data.url);
      setProgress("done");
      setTimeout(() => setProgress(null), 2000);
    } catch (err) {
      setErrorMsg(err.message);
      setProgress("error");
      setTimeout(() => setProgress(null), 3000);
    }

    // Reset file input
    if (fileRef.current) fileRef.current.value = "";
  };

  const mediaEl =
    type === "video" ? (
      <video
        src={src}
        className={className}
        style={style}
        autoPlay
        muted
        loop
        playsInline
        {...rest}
      />
    ) : (
      <img src={src} alt={alt} className={className} style={style} {...rest} />
    );

  if (!isEditing) return mediaEl;

  return (
    <span
      style={{
        position: "relative",
        display: "inline-block",
        cursor: "pointer",
      }}
      onClick={() => fileRef.current?.click()}
      title="Cliquer pour remplacer le média"
    >
      {/* Hidden file input */}
      <input
        ref={fileRef}
        type="file"
        accept={type === "video" ? "video/*" : "image/*"}
        style={{ display: "none" }}
        onChange={handleFileChange}
      />

      {/* Original media with edit overlay */}
      <span
        style={{
          position: "relative",
          display: "block",
          border: "2px dashed rgba(192, 57, 43, 0.55)",
          borderRadius: "4px",
          overflow: "hidden",
        }}
      >
        {mediaEl}

        {/* Overlay */}
        <span
          style={{
            position: "absolute",
            inset: 0,
            background:
              progress === "uploading"
                ? "rgba(0,0,0,0.6)"
                : "rgba(192,57,43,0.0)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transition: "background 0.2s",
          }}
          className="editable-media-overlay"
        >
          {progress === "uploading" && (
            <span style={{ color: "#fff", fontSize: "13px", fontFamily: "monospace" }}>
              Upload…
            </span>
          )}
          {progress === "done" && (
            <span style={{ color: "#27ae60", fontSize: "13px", fontFamily: "monospace" }}>
              ✓ OK
            </span>
          )}
          {progress === "error" && (
            <span
              style={{
                color: "#e74c3c",
                fontSize: "11px",
                fontFamily: "monospace",
                padding: "4px",
                textAlign: "center",
              }}
            >
              Erreur: {errorMsg}
            </span>
          )}
        </span>
      </span>

      {/* Upload label below */}
      <span
        style={{
          display: "block",
          textAlign: "center",
          fontSize: "10px",
          fontFamily: "monospace",
          color: "rgba(192,57,43,0.8)",
          marginTop: "4px",
          letterSpacing: "0.06em",
        }}
      >
        ✏ Remplacer
      </span>

      <style>{`
        .editable-media-overlay:hover {
          background: rgba(192,57,43,0.25) !important;
        }
      `}</style>
    </span>
  );
}
