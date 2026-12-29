// A four-view reflection probe. Objects are in the game's decimetres, Y up.
// Only the nearby blocks are sent to Three, no second copy of the full world.
import { WebGPURenderer, Scene, PerspectiveCamera, BoxGeometry, IcosahedronGeometry,
  InstancedMesh, Matrix4, Color, MeshBasicMaterial, CanvasTexture, SRGBColorSpace } from 'three/webgpu';

export async function createProbe(size, forceWebGL = false) {
  const renderer = new WebGPURenderer({ alpha: true, antialias: false, forceWebGL });
  renderer.setSize(4 * size, size, false);
  let lost = false;
  renderer.onDeviceLost = () => { lost = true; };
  await renderer.init(); // falls back to WebGL2 when WebGPU is unavailable
  renderer.autoClear = false;
  renderer.setClearColor(0, 0);
  const scene = new Scene(), camera = new PerspectiveCamera(90, 1, 1, 1650);
  const m = new Matrix4(), tint = new Color();
  function batch(g, capacity, map = null) {
    const mesh = new InstancedMesh(g, new MeshBasicMaterial({map}), capacity);
    mesh.count = 0; mesh.frustumCulled = false; scene.add(mesh);
    return mesh;
  }
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d'), tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  const houses = batch(new BoxGeometry(), 420, tex);
  const crowns = batch(new IcosahedronGeometry(1), 640);
  const strips = batch(new BoxGeometry(), 420);
  const meshes = [houses, crowns, strips];
  let previous = -1;
  function facade(k) {
    if (previous === Math.round(k * 12)) return;
    previous = Math.round(k * 12);
    ctx.fillStyle = 'white'; ctx.fillRect(0,0,128,128);
    for (let j=0; j<8; j++) for (let i=0; i<6; i++) {
      const bright = ((j*23+i*11)%17)/17;
      ctx.fillStyle = bright < k * 0.65 ? '#fff8db' : '#4e5b70';
      ctx.fillRect(4+i*21,3+j*16,14,11);
    }
    tex.needsUpdate = true;
  }
  function place(mesh,x,y,z,w,h,d,col,mul) {
    if (mesh.count >= mesh.instanceMatrix.count) return;
    m.makeScale(w,h,d).setPosition(x,y,z);
    mesh.setMatrixAt(mesh.count, m);
    mesh.setColorAt(mesh.count++, tint.set(col).multiplyScalar(mul));
  }
  return {
    get lost() { return lost; },
    api: renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL2',
    draw(x, y, z, night, blocks) {
      facade(night);
      for (const b of meshes) b.count = 0;
      for (const o of blocks) {
        if (o.tree) {
          place(crowns,o.x,o.h,o.z,o.r,o.r*0.85,o.r,0x38583a,1-0.86*night);
        } else {
          place(houses,o.x,o.h/2,o.z,o.w,o.h,o.d,o.color,0.84-0.72*night);
          if (o.sign && night>0.1) place(strips,o.x,22,o.z,o.w+1,4,o.d+1,o.sign,night*1.8);
        }
      }
      for (const b of meshes) {
        b.visible = b.count>0;
        if (b.visible) { b.instanceMatrix.needsUpdate = true; b.instanceColor.needsUpdate = true; }
      }
      camera.position.set(x,y,z);
      renderer.clear();
      for (let i=0;i<4;i++) {
        const a=i*Math.PI/2;
        camera.lookAt(x+Math.cos(a),y,z+Math.sin(a));
        renderer.setViewport(i*size,0,size,size);
        renderer.render(scene,camera);
      }
      return renderer.domElement;
    },
    close() {
      for (const b of meshes) { b.geometry.dispose(); b.material.dispose(); b.dispose(); }
      tex.dispose(); renderer.dispose();
    }
  };
}
