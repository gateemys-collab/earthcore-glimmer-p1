import * as THREE from 'three';

const _spherical = new THREE.Spherical();
const _sphericalDelta = new THREE.Spherical();
const _panOffset = new THREE.Vector3();
const _offset = new THREE.Vector3();

/**
 * Full-Screen 3D Cross-Section Camera Controls (Fallout Shelter / SteamWorld Dig feel in 3D!):
 * - 1-finger / Left-drag: Direct smooth pan (X horizontal + Y vertical) across the full-screen earth & caves!
 * - Right-drag / Shift+Left-drag: Gentle clamped 3D inspection angle (azimuth ±20°, polar 66°–89°)
 * - Wheel / 2-finger pinch: Smooth zoom cleanly clamped within full-screen bounds (never exposes empty edges!)
 */
export class OrbitControls {
  constructor(object, domElement) {
    this.object = object;
    this.domElement = domElement;

    this.enabled = true;
    this.target = new THREE.Vector3();

    this.minDistance = 21;
    this.maxDistance = 46;
    this.minPolarAngle = Math.PI / 2.65;
    this.maxPolarAngle = Math.PI / 2.02;
    this.minAzimuthAngle = -0.34;
    this.maxAzimuthAngle = 0.34;

    this.enableDamping = true;
    this.dampingFactor = 0.1;
    this.rotateSpeed = 0.45;
    this.zoomSpeed = 0.9;
    this.panSpeed = 1.05;
    this.allowLeftPan = true;

    this.panBounds = {
      minX: -18,
      maxX: 18,
      minY: -22.5,
      maxY: 2.6,
      minZ: -1.5,
      maxZ: 1.5,
    };

    this.onUserInteract = null;

    this._scale = 1;
    this._state = 'none';
    this._pointers = new Map();
    this._startPt = new THREE.Vector2();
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

  _notifyInteract() {
    if (this.onUserInteract) this.onUserInteract();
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
        this._state = 'pan';
        this._startPt.set(e.clientX, e.clientY);
      } else if ((e.button === 0 || e.pointerType === 'touch') && this.allowLeftPan) {
        this._state = 'pan';
        this._startPt.set(e.clientX, e.clientY);
      } else {
        this._state = 'none';
      }
    } else if (this._pointers.size === 2) {
      const m = this._getPinchMetrics();
      this._state = 'dolly-pan';
      this._dollyStartDist = m.dist;
      this._pinchMidStart.set(m.midX, m.midY);
      this._notifyInteract();
    }
  }

  _onPointerMove(e) {
    if (!this.enabled || !this._pointers.has(e.pointerId)) return;
    const prev = this._pointers.get(e.pointerId);
    this._dragDistance += Math.hypot(e.clientX - prev.x, e.clientY - prev.y);
    this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (this._dragDistance > 5) {
      this._notifyInteract();
    }

    const h = Math.max(this.domElement.clientHeight, 1);

    if (this._state === 'pan' && this._pointers.size === 1) {
      const dx = e.clientX - this._startPt.x;
      const dy = e.clientY - this._startPt.y;
      this._panXY(dx, dy);
      this._startPt.set(e.clientX, e.clientY);
    } else if (this._state === 'tilt' && this._pointers.size === 1) {
      const dx = e.clientX - this._startPt.x;
      const dy = e.clientY - this._startPt.y;
      _sphericalDelta.theta -= (2 * Math.PI * dx / h) * this.rotateSpeed;
      _sphericalDelta.phi -= (2 * Math.PI * dy / h) * this.rotateSpeed;
      this._startPt.set(e.clientX, e.clientY);
    } else if (this._state === 'dolly-pan' && this._pointers.size >= 2) {
      const m = this._getPinchMetrics();
      if (this._dollyStartDist > 0 && m.dist > 0) {
        this._scale *= Math.pow(this._dollyStartDist / m.dist, this.zoomSpeed);
      }
      const dx = m.midX - this._pinchMidStart.x;
      const dy = m.midY - this._pinchMidStart.y;
      this._panXY(dx, dy);
      this._dollyStartDist = m.dist;
      this._pinchMidStart.set(m.midX, m.midY);
    }
  }

  _onPointerUp(e) {
    if (!this._pointers.has(e.pointerId)) return;
    this._pointers.delete(e.pointerId);
    if (this._pointers.size === 1) {
      const remaining = Array.from(this._pointers.values())[0];
      this._state = 'pan';
      this._startPt.set(remaining.x, remaining.y);
    } else if (this._pointers.size === 0) {
      this._state = 'none';
    }
  }

  _onWheel(e) {
    if (!this.enabled) return;
    e.preventDefault();
    this._notifyInteract();
    const zoomFactor = Math.pow(0.93, this.zoomSpeed);
    if (e.deltaY > 0) {
      this._scale /= zoomFactor;
    } else if (e.deltaY < 0) {
      this._scale *= zoomFactor;
    }
  }

  _panXY(dx, dy) {
    const h = Math.max(this.domElement.clientHeight, 1);
    const dist = this.object.position.distanceTo(this.target);
    const visH = 2 * dist * Math.tan((this.object.fov * 0.5) * Math.PI / 180.0);
    // Natural grab-and-drag: dragging left pulls world left (camera looks right), dragging up pulls underground up!
    _panOffset.x -= (dx / h) * visH * this.panSpeed;
    _panOffset.y += (dy / h) * visH * this.panSpeed;
  }

  resetDeltas() {
    _sphericalDelta.set(0, 0, 0);
    _panOffset.set(0, 0, 0);
    this._scale = 1;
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
      this.target.y = Math.max(this.panBounds.minY, Math.min(this.panBounds.maxY, this.target.y));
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
