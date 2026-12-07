import { LAYER_THEMES, LAYER_Y } from '../config.js';
import { createCavernEnvironment } from '../models/cavern.js';
import { createCavernAtmosphere } from '../models/atmosphere.js';

export const layer1RootsPlugin = {
  id: -1,
  key: 'roots',
  label: LAYER_THEMES['-1'].label,
  subtitle: LAYER_THEMES['-1'].subtitle,
  icon: LAYER_THEMES['-1'].icon,
  y: LAYER_Y['-1'],
  theme: LAYER_THEMES['-1'],
  tunnelTheme: 'earth_moss',
  unlockedByDefault: true,
  mount({ mats }) {
    const env = createCavernEnvironment(mats);
    const atmo = createCavernAtmosphere();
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
