import { useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import { Color, Euler, Matrix4, Quaternion, Vector3 } from "three";
import type { BufferGeometry, InstancedMesh } from "three";

export interface Item {
  readonly position: readonly [number, number, number];
  readonly scale: readonly [number, number, number];
  readonly turn?: number;
  readonly color: string;
}

/** 同じ形の模型をまとめて描く（数百個を1回の描画で出す）。 */
export function Instances({
  geometry,
  items,
  castShadow = true,
}: {
  readonly geometry: BufferGeometry;
  readonly items: readonly Item[];
  readonly castShadow?: boolean;
}) {
  const ref = useRef<InstancedMesh>(null);
  const invalidate = useThree((state) => state.invalidate);
  // 数が変わるたびに作り直さないよう、余裕を持った数で確保する
  const capacity = Math.max(64, Math.ceil(items.length / 256) * 256);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (mesh === null) return;
    const matrix = new Matrix4();
    const rotation = new Quaternion();
    const color = new Color();
    items.forEach((item, index) => {
      rotation.setFromEuler(new Euler(0, item.turn ?? 0, 0));
      matrix.compose(new Vector3(...item.position), rotation, new Vector3(...item.scale));
      mesh.setMatrixAt(index, matrix);
      mesh.setColorAt(index, color.set(item.color));
    });
    mesh.count = items.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    invalidate();
  }, [items, capacity, invalidate]);

  return (
    <instancedMesh
      key={capacity}
      ref={ref}
      args={[geometry, undefined, capacity]}
      castShadow={castShadow}
      receiveShadow
    >
      <meshStandardMaterial roughness={0.85} />
    </instancedMesh>
  );
}
