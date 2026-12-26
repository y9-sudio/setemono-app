import { Canvas } from "@react-three/fiber";
import { useMemo } from "react";
import {
  BoxGeometry,
  BufferGeometry,
  CapsuleGeometry,
  ConeGeometry,
  Float32BufferAttribute,
  SphereGeometry,
} from "three";
import { Instances } from "./Instances";
import { Label, TownControls } from "./sceneParts";
import { BOARD, SCENERY, townItems } from "./townItems";
import { TOWN_DEPTH, TOWN_LAYOUT, TOWN_WIDTH } from "./townLayout";
import type { TownModel } from "./townModel";

/** 底面が y=0 にある、一辺1の箱 */
const BOX = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
const CONE = new ConeGeometry(0.5, 1, 7).translate(0, 0.5, 0);
const HILL = new SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
const FIGURE = new CapsuleGeometry(0.055, 0.13, 3, 8).translate(0, 0.12, 0);

/** 切妻の屋根（一辺1、棟は x 方向） */
function gableGeometry(): BufferGeometry {
  const h = 0.5;
  const [a, b, c, d] = [
    [-h, 0, -h],
    [h, 0, -h],
    [h, 0, h],
    [-h, 0, h],
  ] as const;
  const [e, f] = [
    [-h, 1, 0],
    [h, 1, 0],
  ] as const;
  const faces = [d, c, f, d, f, e, b, a, e, b, e, f, a, d, e, c, b, f];
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(faces.flat(), 3));
  geometry.computeVertexNormals();
  return geometry;
}
const GABLE = gableGeometry();

function ProtagonistHouse({ owns, label }: { readonly owns: boolean; readonly label: string }) {
  const { x, z } = TOWN_LAYOUT.protagonistHome;
  return (
    <group position={[x, 0.075, z]}>
      <mesh geometry={BOX} scale={[0.8, 0.44, 0.66]} castShadow receiveShadow>
        <meshStandardMaterial color="#fffaf0" />
      </mesh>
      <mesh geometry={GABLE} position={[0, 0.44, 0]} scale={[0.94, 0.36, 0.82]} castShadow>
        <meshStandardMaterial color={owns ? "#1f9d57" : "#e0702b"} />
      </mesh>
      <mesh geometry={BOX} position={[0.3, 0.6, 0]} scale={[0.03, 0.75, 0.03]}>
        <meshStandardMaterial color="#555" />
      </mesh>
      <mesh geometry={BOX} position={[0.45, 1.12, 0]} scale={[0.3, 0.2, 0.02]}>
        <meshStandardMaterial color="#e11d48" />
      </mesh>
      <Label text={label} position={[0.3, 1.9, 0]} />
    </group>
  );
}

export default function TownScene({
  town,
  sidewalk,
  protagonistLabel,
}: {
  readonly town: TownModel;
  readonly sidewalk: string;
  readonly protagonistLabel: string;
}) {
  const items = useMemo(() => townItems(town, sidewalk), [town, sidewalk]);
  return (
    <Canvas
      shadows="percentage"
      frameloop="demand"
      dpr={[1, 2]}
      camera={{ position: [22, 40, 62], fov: 30, near: 1, far: 250 }}
    >
      <color attach="background" args={["#dbe9f3"]} />
      <hemisphereLight args={["#ffffff", "#b9c7a6", 1.6]} />
      <directionalLight
        position={[-22, 34, 20]}
        intensity={2.4}
        color="#fff3dc"
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
        shadow-camera-near={5}
        shadow-camera-far={90}
        shadow-normalBias={0.03}
      />

      {/* ジオラマの台と地面（飾り） */}
      <mesh
        geometry={BOX}
        position={[0, -1.3, BOARD.centerZ]}
        scale={[BOARD.width, 1, BOARD.depth]}
      >
        <meshStandardMaterial color="#8a6746" roughness={0.7} />
      </mesh>
      <mesh
        geometry={BOX}
        position={[0, -0.3, BOARD.centerZ]}
        scale={[BOARD.width - 0.5, 0.29, BOARD.depth - 0.5]}
        receiveShadow
      >
        <meshStandardMaterial color="#9fbf7f" />
      </mesh>
      <mesh
        geometry={BOX}
        position={[0, -0.05, 0]}
        scale={[TOWN_WIDTH, 0.055, TOWN_DEPTH]}
        receiveShadow
      >
        <meshStandardMaterial color="#c9c7c0" />
      </mesh>
      {/* 川（飾り） */}
      <mesh
        geometry={BOX}
        position={[TOWN_WIDTH / 2 + 1.7, -0.05, BOARD.centerZ]}
        scale={[1.7, 0.06, BOARD.depth - 0.5]}
        receiveShadow
      >
        <meshStandardMaterial color="#6fb1d6" roughness={0.25} />
      </mesh>
      <Instances geometry={HILL} items={SCENERY.hills} />
      <Instances geometry={CONE} items={SCENERY.trees} />
      <Instances geometry={BOX} items={SCENERY.trunks} castShadow={false} />

      <Instances geometry={BOX} items={items.flats} castShadow={false} />
      <Instances geometry={BOX} items={items.boxes} />
      <Instances geometry={GABLE} items={items.roofs} />
      <Instances geometry={FIGURE} items={items.figures} />
      {town.protagonistHome === "here" && (
        <ProtagonistHouse owns={town.protagonistOwns} label={protagonistLabel} />
      )}

      <TownControls target={[-2, 0, -1]} />
    </Canvas>
  );
}
