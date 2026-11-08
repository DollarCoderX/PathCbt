import sky from "@/assets/sky.jpg";

/** Decorative bitmap cloud layers; CSS motion pauses for reduced-motion users. */
export function CloudScene({ lower = false }: { lower?: boolean }) {
  return (
    <div aria-hidden="true" className={`cloud-scene ${lower ? "cloud-scene-lower" : "cloud-scene-top"}`}>
      <img src={sky} alt="" className="cloud-layer cloud-layer-near" />
      <img src={sky} alt="" className="cloud-layer cloud-layer-far" />
    </div>
  );
}