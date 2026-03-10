import FullscreenDepthExperience from "../components/webgl/FullscreenDepthExperience";
import { experiences } from "../data/experiences";

export default function Home() {
  return (
    <FullscreenDepthExperience
      experiences={experiences}
    />
  );
}
