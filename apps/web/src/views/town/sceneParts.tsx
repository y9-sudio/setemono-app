import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { CanvasTexture, LinearFilter, SRGBColorSpace } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

/** マウス・指で街を回す・寄る・動かす。動いたときだけ描き直す。 */
export function TownControls({ target }: { readonly target: readonly [number, number, number] }) {
  const camera = useThree((state) => state.camera);
  const element = useThree((state) => state.gl.domElement);
  const invalidate = useThree((state) => state.invalidate);
  const [x, y, z] = target;
  useEffect(() => {
    const controls = new OrbitControls(camera, element);
    controls.target.set(x, y, z);
    controls.minDistance = 8;
    controls.maxDistance = 110;
    controls.minPolarAngle = 0.2;
    controls.maxPolarAngle = 1.35;
    controls.screenSpacePanning = false;
    const redraw = () => {
      invalidate();
    };
    controls.addEventListener("change", redraw);
    controls.update();
    invalidate();
    return () => {
      controls.removeEventListener("change", redraw);
      controls.dispose();
    };
  }, [camera, element, invalidate, x, y, z]);
  return null;
}

function labelTexture(text: string): { texture: CanvasTexture; aspect: number } | null {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (context === null) return null;
  const font = 'bold 44px system-ui, "Yu Gothic UI", sans-serif';
  context.font = font;
  canvas.width = Math.ceil(context.measureText(text).width) + 48;
  canvas.height = 76;
  context.font = font;
  context.fillStyle = "#ffffff";
  context.beginPath();
  context.roundRect(0, 0, canvas.width, canvas.height, 16);
  context.fill();
  context.fillStyle = "#9f1239";
  context.textBaseline = "middle";
  context.fillText(text, 24, canvas.height / 2 + 2);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearFilter;
  return { texture, aspect: canvas.width / canvas.height };
}

/** いつもこちらを向く文字の札。建物に隠れないように手前に描く。 */
export function Label({
  text,
  position,
}: {
  readonly text: string;
  readonly position: readonly [number, number, number];
}) {
  const label = useMemo(() => labelTexture(text), [text]);
  useEffect(
    () => () => {
      label?.texture.dispose();
    },
    [label],
  );
  if (label === null) return null;
  const height = 0.021;
  return (
    <sprite position={[...position]} scale={[height * label.aspect, height, 1]} renderOrder={10}>
      <spriteMaterial
        map={label.texture}
        depthTest={false}
        sizeAttenuation={false}
        toneMapped={false}
      />
    </sprite>
  );
}
