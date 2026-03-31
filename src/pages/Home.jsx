import { useState, useRef } from "react";
import FullscreenDepthExperience from "../components/webgl/FullscreenDepthExperience";
import IntroGate from "../components/ui/IntroGate";
import { experiences } from "../data/experiences";

export default function Home() {
  const [entered,      setEntered]      = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const enterRef = useRef(null);

  // Called immediately when user clicks "Entrer" — triggers WebGL wipe transition
  const handleEnter = () => {
    enterRef.current?.();
  };

  // Called after the Entry WebGL transition completes — unlock navigation + audio
  const handleEntered = () => {
    setEntered(true);
    setAudioEnabled(true);
  };

  return (
    <>
      <FullscreenDepthExperience
        experiences={experiences}
        locked={!entered}
        audioEnabled={audioEnabled}
        hubSrc="/videos/hub.mp4"
        enterRef={enterRef}
        onEntered={handleEntered}
      />
      {!entered && <IntroGate onEnter={handleEnter} />}
    </>
  );
}
