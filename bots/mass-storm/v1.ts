import { brain } from '@slopwar/ai/v1';
import { defineBot } from '@slopwar/api';

export default defineBot({
  id: 'mass-storm',
  name: 'Mass Storm',
  color: 'red',
  desc: 'Steady macro and timed pushes',
  avatar: 'torpedo-ray',
  race: 'fish',
  onStep(ctx) {
    const ai = brain(ctx);
    ai.want('torpedo-ray');
    ai.control('torpedo-ray', ray => {
      ray.cast("storm", { hits: 4 }) || ray.keepAway(10);
    })
    ai.autopilot();
  },
});
