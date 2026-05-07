import * as THREE from 'three/webgpu';
const { WebGPURenderer } = THREE;

export class Renderer {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1a1a2e);

    const aspect = window.innerWidth / window.innerHeight;
    const halfH = 6;
    this.camera = new THREE.OrthographicCamera(
      -halfH * aspect, halfH * aspect,
      halfH, -halfH,
      0.1, 1000
    );
    this.camera.position.set(0, 0, 100);
    this.camera.lookAt(0, 0, 0);

    this._halfH = halfH;
    this._webgpu = null;
    this.container = document.getElementById('canvas-container');
  }

  async init() {
    let renderer;
    try {
      renderer = new WebGPURenderer({ antialias: false, powerPreference: 'high-performance' });
      await renderer.init();
      console.log('WebGPU renderer initialized');
    } catch (err) {
      console.warn('WebGPU unavailable, using WebGL fallback:', err.message);
      renderer = new THREE.WebGLRenderer({ antialias: false });
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    this.container.appendChild(renderer.domElement);
    this._webgpu = renderer;

    window.addEventListener('resize', () => this._onResize());
    return renderer;
  }

  _onResize() {
    const aspect = window.innerWidth / window.innerHeight;
    this.camera.left = -this._halfH * aspect;
    this.camera.right = this._halfH * aspect;
    this.camera.updateProjectionMatrix();
    this._webgpu.setSize(window.innerWidth, window.innerHeight);
  }

  cameraFollow(wx, wy, mapW, mapH) {
    // clamp camera to map bounds
    const halfW = this._halfH * (window.innerWidth / window.innerHeight);
    const halfH = this._halfH;
    const cx = Math.max(-mapW / 2 + halfW, Math.min(mapW / 2 - halfW, wx));
    const cy = Math.max(-mapH / 2 + halfH, Math.min(mapH / 2 - halfH, wy));
    this.camera.position.x = cx;
    this.camera.position.y = cy;
  }

  render() {
    if (this._webgpu) {
      this._webgpu.render(this.scene, this.camera);
    }
  }

  get gl() { return this._webgpu; }
}
