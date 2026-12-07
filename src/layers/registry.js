import * as THREE from 'three';

/**
 * Multi-Floor Plugin Container Registry (Step 1 Architecture).
 * Every subterranean depth is registered as a self-contained layer plugin so
 * future floors (-2F River & Crystals, -3F Hot Springs, -NF...) plug in seamlessly
 * without rewriting camera, shaft, simulation, or UI logic.
 */
export function createLayerRegistry({ scene, mats }) {
  const plugins = new Map();
  const order = []; // ordered top-to-bottom: [0, -1, -2, ...]
  const unlocked = new Set();

  function register(pluginDef) {
    const rootGroup = new THREE.Group();
    rootGroup.name = `Layer_${pluginDef.id}F_${pluginDef.key}`;

    const contentGroup = new THREE.Group();
    contentGroup.name = `Content_${pluginDef.id}F`;
    contentGroup.position.y = pluginDef.y;

    const mounted = pluginDef.mount({ mats, contentGroup });
    if (mounted.envGroup) rootGroup.add(mounted.envGroup);
    if (mounted.atmoGroup) rootGroup.add(mounted.atmoGroup);
    rootGroup.add(contentGroup);
    scene.add(rootGroup);

    const record = {
      id: pluginDef.id,
      key: pluginDef.key,
      label: pluginDef.label,
      subtitle: pluginDef.subtitle,
      icon: pluginDef.icon,
      y: pluginDef.y,
      theme: pluginDef.theme,
      tunnelTheme: pluginDef.tunnelTheme || 'earth_moss',
      rootGroup,
      contentGroup,
      envGroup: mounted.envGroup || null,
      atmoGroup: mounted.atmoGroup || null,
      critters: mounted.critters || [],
      update: mounted.update || (() => {}),
      setVisible(v) {
        rootGroup.visible = v;
      },
    };

    plugins.set(pluginDef.id, record);
    order.push(pluginDef.id);
    order.sort((a, b) => b - a); // 0, -1, -2 ...

    if (pluginDef.unlockedByDefault) {
      unlocked.add(pluginDef.id);
    }
    return record;
  }

  function unlockLayer(id) {
    if (plugins.has(id)) unlocked.add(id);
  }

  function isUnlocked(id) {
    return unlocked.has(id);
  }

  function getLayer(id) {
    return plugins.get(id) || null;
  }

  function getAllLayers() {
    return order.map((id) => plugins.get(id));
  }

  function getUnlockedLayers() {
    return order.filter((id) => unlocked.has(id)).map((id) => plugins.get(id));
  }

  function getDeepestUnlockedLayer() {
    const list = getUnlockedLayers();
    return list.length ? list[list.length - 1] : null;
  }

  function setVisibleBetween(layerA, layerB) {
    const hi = Math.max(layerA, layerB);
    const lo = Math.min(layerA, layerB);
    for (const rec of plugins.values()) {
      rec.setVisible(rec.id <= hi && rec.id >= lo);
    }
  }

  function setOnlyVisible(activeId) {
    for (const rec of plugins.values()) {
      rec.setVisible(rec.id === activeId);
    }
  }

  function updateVisible(elapsed, dt) {
    for (const rec of plugins.values()) {
      if (rec.rootGroup.visible) {
        rec.update(elapsed, dt);
      }
    }
  }

  return {
    register,
    unlockLayer,
    isUnlocked,
    getLayer,
    getAllLayers,
    getUnlockedLayers,
    getDeepestUnlockedLayer,
    setVisibleBetween,
    setOnlyVisible,
    updateVisible,
  };
}
