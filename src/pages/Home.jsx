import { useState } from "react";
import FullscreenDepthExperience from "../components/webgl/FullscreenDepthExperience";
import IntroGate from "../components/ui/IntroGate";
import { experiences } from "../data/experiences";

export default function Home() {
  const [entered, setEntered] = useState(false);

  return (
    <>
      <FullscreenDepthExperience
        experiences={experiences}
        locked={!entered}
      />
      {!entered && <IntroGate onEnter={() => setEntered(true)} />}
    </>
  );
}
