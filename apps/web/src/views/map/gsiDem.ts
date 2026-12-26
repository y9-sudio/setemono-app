import type { AddProtocolAction } from "maplibre-gl";
import { gsiDemToTerrarium } from "./mapModel";

/**
 * 地理院の標高タイルを、地図ライブラリの「gsidem://<タイルのURL>」という読み込み口で、Terrarium 形式に
 * 変えて渡す（ブラウザの中だけで使う。変換の式は mapModel.ts の gsiDemToTerrarium）。
 * 海などタイルがない場所（404）は高さ0mのタイルにする。
 */
export const GSI_DEM_PROTOCOL = "gsidem";

const SIZE = 256;

async function flatTile(): Promise<ImageBitmap> {
  const canvas = new OffscreenCanvas(SIZE, SIZE);
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("2D の描画ができません");
  // Terrarium の 0m：R＝128, G＝0, B＝0
  context.fillStyle = "rgb(128, 0, 0)";
  context.fillRect(0, 0, SIZE, SIZE);
  return createImageBitmap(canvas);
}

export const loadGsiDemTile: AddProtocolAction = async (params, abortController) => {
  const url = params.url.replace(`${GSI_DEM_PROTOCOL}://`, "");
  const response = await fetch(url, { signal: abortController.signal });
  if (response.status === 404) return { data: await flatTile() };
  if (!response.ok) throw new Error(`標高タイルを読み込めません（${String(response.status)}）`);
  const source = await createImageBitmap(await response.blob());
  const canvas = new OffscreenCanvas(source.width, source.height);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (context === null) throw new Error("2D の描画ができません");
  context.drawImage(source, 0, 0);
  const image = context.getImageData(0, 0, source.width, source.height);
  gsiDemToTerrarium(image.data);
  context.putImageData(image, 0, 0);
  return { data: await createImageBitmap(canvas) };
};
