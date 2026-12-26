import { Component, type ReactNode } from "react";

/** 3D を描けないとき（WebGL が使えないなど）も、模型の読み方の表は使えるようにする。 */
export class SceneBoundary extends Component<
  { readonly children: ReactNode },
  { readonly error: string | null }
> {
  override state: { readonly error: string | null } = { error: null };

  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error.message : String(error) };
  }

  override render() {
    return this.state.error === null ? (
      this.props.children
    ) : (
      <p className="map-loading negative">街並みを表示できません：{this.state.error}</p>
    );
  }
}
