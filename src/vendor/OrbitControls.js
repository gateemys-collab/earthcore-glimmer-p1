import * as THREE from 'three';

const _spherical = new THREE.Spherical();
const _sphericalDelta = new THREE.Spherical();
const _panOffset = new THREE.Vector3();
const _offset = new THREE.Vector3();
const _v = new THREE.Vector3();

/**
 * Lightweight damped OrbitControls tailored for anti-motion-sickness 3D dioramas.
 * Supports mouse orbit/pan/zoom and touch 1-finger orbit + 2-finger pinch/pan.
 */
export class OrbitControls {
  constructor(object, domElement) {
    this.object = object;
    this.domElement = domElement;

    this.enabled = true;
    this.target = new THREE.Vector3();

    this.minDistance = 24;
    this.maxDistance = 56;
    this.minPolarAngle = Math.PI / 4.2;
    this.maxPolarAngle = Math.PI / 3.2;
    this.minAzimuthAngle = -Infinity;
    this.maxAzimuthAngle = Infinity;

    this.enableDamping = true;
    this.dampingFactor = 0.065;
    this.rotateSpeed = 0.62;
    this.zoomSpeed = 0.9;
    this.panSpeed = 0.78;
    this.enableRotate = true;
    this.enableZoom = true;
    this.enablePan = true;

    // Optional horizontal bounds for target clamping
    this.panBounds = {
      minX: -12,
      maxX: 12,
      minZ: -7,
      maxZ: 7,
    };

    this._scale = 1;
    this._state = 'none';
    this._pointers = new Map();
    this._rotateStart = new THREE.Vector2();
    this._panStart = new THREE.Vector2();
    this._dollyStartDist = 0;
    this._pinchMidStart = new THREE.Vector2();
    this._dragDistance = 0;

    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
    this._onWheel = this._onWheel.bind(this);
    this._onContextMenu = (e) => e.preventDefault();

    this.domElement.style.touchAction = 'none';
    this.domElement.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
    this.domElement.addEventListener('wheel', this._onWheel, { passive: false });
    this.domElement.addEventListener('contextmenu', this._onContextMenu);

    this.update();
  }

  get lastDragDistance() {
    return this._dragDistance;
  }

  _getPinchMetrics() {
    const pts = Array.from(this._pointers.values());
    const dx = pts[0].x - pts[1].x;
    const dy = pts[0].y - pts[1].y;
    return {
      dist: Math.hypot(dx, dy),
      midX: (pts[0].x + pts[1].x) * 0.5,
      midY: (pts[0].y + pts[1].y) * 0.5,
    };
  }

  _onPointerDown(e) {
    if (!this.enabled) return;
    this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this._dragDistance = 0;

    if (this._pointers.size === 1) {
      if (e.button === 2 || e.button === 1 || (e.button === 0 && e.shiftKey)) {
        if (this.enablePan) {
          this._state = 'pan';
          this._panStart.set(e.clientX, e.clientY);
        }
      } else if (e.button === 0 || e.pointerType === 'touch') {
        if (this.enableRotate) {
          this._state = 'rotate';
          this._rotateStart.set(e.clientX, e.clientY);
        }
      }
    } else if (this._pointers.size === 2) {
      const m = this._getPinchMetrics();
      this._state = 'dolly-pan';
      this._dollyStartDist = m.dist;
      this._pinchMidStart.set(m.midX, m.midY);
    }
  }

  _onPointerMove(e) {
    if (!this.enabled || !this._pointers.has(e.pointerId)) return;
    const prev = this._pointers.get(e.pointerId);
    this._dragDistance += Math.hypot(e.clientX - prev.x, e.clientY - prev.y);
    this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const el = this.domElement;
    const h = Math.max(el.clientHeight, 1);

    if (this._state === 'rotate' && this._pointers.size === 1) {
      const dx = e.clientX - this._rotateStart.x;
      const dy = e.clientY - this._rotateStart.y;
      _sphericalDelta.theta -= (2 * Math.PI * dx / h) * this.rotateSpeed;
      _sphericalDelta.phi -= (2 * Math.PI * dy / h) * this.rotateSpeed;
      this._rotateStart.set(e.clientX, e.clientY);
    } else if (this._state === 'pan' && this._pointers.size === 1) {
      const dx = e.clientX - this._panStart.x;
      const dy = e.clientY - this._panStart.y;
      this._panScreen(dx, dy);
      this._panStart.set(e.clientX, e.clientY);
    } else if (this._state === 'dolly-pan' && this._pointers.size >= 2) {
      const m = this._getPinchMetrics();
      if (this.enableZoom && this._dollyStartDist > 0 && m.dist > 0) {
        const ratio = this._dollyStartDist / m.dist;
        this._scale *= Math.pow(ratio, this.zoomSpeed);
      }
      if (this.enablePan) {
        const dx = m.midX - this._pinchMidStart.x;
        const dy = m.midY - this._pinchMidStart.y;
        this._panScreen(dx, dy);
      }
      this._dollyStartDist = m.dist;
      this._pinchMidStart.set(m.midX, m.midY);
    }
  }

  _onPointerUp(e) {
    if (!this._pointers.has(e.pointerId)) return;
    this._pointers.delete(e.pointerId);
    if (this._pointers.size === 1) {
      const remaining = Array.from(this._pointers.values())[0];
      this._state = 'rotate';
      this._rotateStart.set(remaining.x, remaining.y);
    } else if (this._pointers.size === 0) {
      this._state = 'none';
    }
  }

  _onWheel(e) {
    if (!this.enabled || !this.enableZoom) return;
    e.preventDefault();
    const zoomFactor = Math.pow(0.95, this.zoomSpeed);
    if (e.deltaY > 0) {
      this._scale /= zoomFactor;
    } else if (e.deltaY < 0) {
      this._scale *= zoomFactor;
    }
  }

  _panScreen(deltaX, deltaY) {
    const el = this.domElement;
    const h = Math.max(el.clientHeight, 1);
    const cam = this.object;

    _offset.copy(cam.position).sub(this.target);
    let targetDistance = _offset.length();
    targetDistance *= Math.tan((cam.fov * 0.5) * Math.PI / 180.0);

    const moveX = (2 * deltaX * targetDistance / h) * this.panSpeed;
    const moveY = (2 * deltaY * targetDistance / h) * this.panSpeed;

    // Horizontal-plane pan (strictly keeps Y steady so floor height never drifts)
    _v.setFromMatrixColumn(cam.matrix, 0);
    _v.y = 0;
    if (_v.lengthSq() > 1e-6) _v.normalize();
    _panOffset.addScaledVector(_v, -moveX);

    _v.setFromMatrixColumn(cam.matrix, 2);
    _v.y = 0;
    if (_v.lengthSq() > 1e-6) _v.normalize();
    _panOffset.addScaledVector(_v, -moveY);
  }

  update() {
    const cam = this.object;
    _offset.copy(cam.position).sub(this.target);
    _spherical.setFromVector3(_offset);

    if (this.enableDamping) {
      _spherical.theta += _sphericalDelta.theta * this.dampingFactor;
      _spherical.phi += _sphericalDelta.phi * this.dampingFactor;
    } else {
      _spherical.theta += _sphericalDelta.theta;
      _spherical.phi += _sphericalDelta.phi;
    }

    _spherical.theta = Math.max(this.minAzimuthAngle, Math.min(this.maxAzimuthAngle, _spherical.theta));
    _spherical.phi = Math.max(this.minPolarAngle, Math.min(this.maxPolarAngle, _spherical.phi));
    _spherical.makeSafe();

    _spherical.radius *= this._scale;
    _spherical.radius = Math.max(this.minDistance, Math.min(this.maxDistance, _spherical.radius));

    if (this.enableDamping) {
      this.target.addScaledVector(_panOffset, this.dampingFactor);
    } else {
      this.target.add(_panOffset);
    }

    if (this.panBounds) {
      this.target.x = Math.max(this.panBounds.minX, Math.min(this.panBounds.maxX, this.target.x));
      this.target.z = Math.max(this.panBounds.minZ, Math.min(this.panBounds.maxZ, this.target.z));
    }

    _offset.setFromSpherical(_spherical);
    cam.position.copy(this.target).add(_offset);
    cam.lookAt(this.target);

    if (this.enableDamping) {
      _sphericalDelta.theta *= (1 - this.dampingFactor);
      _sphericalDelta.phi *= (1 - this.dampingFactor);
      _panOffset.multiplyScalar(1 - this.dampingFactor);
    } else {
      _sphericalDelta.set(0, 0, 0);
      _panOffset.set(0, 0, 0);
    }
    this._scale = 1;
  }

  dispose() {
    this.domElement.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    this.domElement.removeEventListener('wheel', this._onWheel);
    this.domElement.removeEventListener('contextmenu', this._onContextMenu);
  }
}
