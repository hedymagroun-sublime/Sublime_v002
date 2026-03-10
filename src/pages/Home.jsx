import { useState } from "react";
import FullscreenDepthExperience from "../components/webgl/FullscreenDepthExperience";
import IntroGate from "../components/ui/IntroGate";
import { experiences } from "../data/experiences";

export default function Home() {
  const [entered,      setEntered]      = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);

  // Called when user clicks "Entrer" — first real interaction
  // → unlock navigation + enable audio (browser allows it after user gesture)
  const handleEnter = () => {
    setEntered(true);
    setAudioEnabled(true);
  };

  return (
    <>
      <FullscreenDepthExperience
        experiences={experiences}
        locked={!entered}
        audioEnabled={audioEnabled}
      />
      {!entered && <IntroGate onEnter={handleEnter} />}
    </>
  );
}
