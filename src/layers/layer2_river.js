import { LAYER_THEMES, LAYER_Y } from '../config.js';
import { createRiverAtmosphere, createRiverCavernEnvironment } from '../models/river_cavern.js';

export const layer2RiverPlugin = {
  id: -2,
  key: 'river',
  label: LAYER_THEMES['-2'].label,
  subtitle: LAYER_THEMES['-2'].subtitle,
  icon: LAYER_THEMES['-2'].icon,
  y: LAYER_Y['-2'],
  theme: LAYER_THEMES['-2'],
  tunnelTheme: 'crystal_water',
  unlockedByDefault: false,
  mount({ mats }) {
    const env = createRiverCavernEnvironment(mats);
    const atmo = createRiverAtmosphere();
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
