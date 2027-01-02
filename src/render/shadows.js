import * as T from "three";
// Combine foot contact and sunlight falloff in one instanced pass.
export function soldierShadows(scene, light) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d");
  function ellipse(x, y, w, h, opacity) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, h);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, "rgba(10,7,18," + opacity + ")");
    g.addColorStop(1, "rgba(10,7,18,0)");
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  ellipse(64, 77, 35, 51, 0.44);
  ellipse(64, 40, 51, 33, 0.8);
  const mesh = new T.InstancedMesh(
    new T.PlaneGeometry(48, 68).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
    }),
    12,
  );
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(mesh);
  const tmp = new T.Object3D(),
    dir = new T.Vector3();
  return (actors) => {
    dir.subVectors(light.target.position, light.position);
    dir.y = 0;
    dir.normalize();
    tmp.rotation.y = Math.atan2(dir.x, dir.z);
    mesh.count = 0;
    for (const a of actors) {
      if (!a.visible || !a.children[0].visible) continue;
      tmp.position.copy(a.position).addScaledVector(dir, 12.75);
      tmp.position.y += 0.45;
      tmp.updateMatrix();
      mesh.setMatrixAt(mesh.count++, tmp.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
}
