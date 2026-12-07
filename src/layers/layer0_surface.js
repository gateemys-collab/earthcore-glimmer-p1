import { LAYER_THEMES, LAYER_Y } from '../config.js';
import { createSurfaceEnvironment } from '../models/surface.js';
import { createSurfaceAtmosphere } from '../models/atmosphere.js';

export const layer0SurfacePlugin = {
  id: 0,
  key: 'surface',
  label: LAYER_THEMES[0].label,
  subtitle: LAYER_THEMES[0].subtitle,
  icon: LAYER_THEMES[0].icon,
  y: LAYER_Y[0],
  theme: LAYER_THEMES[0],
  unlockedByDefault: true,
  mount({ mats }) {
    const env = createSurfaceEnvironment(mats);
    const atmo = createSurfaceAtmosphere();
    return {
      envGroup: env.group,
      atmoGroup: atmo.group,
      update(elapsed, dt) {
        env.update(elapsed, dt);
        atmo.update(elapsed, dt);
      },
    };
  },
};
