import "./BgVideo.css";

export default function BgVideo({ src = "/videos/showreel.mp4" }) {
  return (
    <div className="bg-video-wrap">
      <video
        className="bg-video"
        src={src}
        autoPlay
        muted
        loop
        playsInline
      />
      <div className="bg-video-overlay" />
    </div>
  );
}
