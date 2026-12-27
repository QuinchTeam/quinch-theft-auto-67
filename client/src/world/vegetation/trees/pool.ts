import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"

// Each model and level of detail owns a pool. A hidden camera obstruction
// must become visible again when its mesh is reused by another placement.
export class TreePool {
  private readonly spare: Mesh[] = []

  constructor(private readonly model: Mesh) {
    model.setEnabled(false)
  }

  take() {
    const tree = this.spare.pop() ?? this.model.clone(this.model.name)
    tree.unfreezeWorldMatrix()
    tree.isVisible = true
    tree.setEnabled(true)
    return tree
  }

  release(tree: Mesh) {
    tree.setEnabled(false)
    this.spare.push(tree)
  }
}
