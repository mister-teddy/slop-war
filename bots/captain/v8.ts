import { brain } from '@slopwar/ai/v1';
import { defineBot } from '@slopwar/api';

export default defineBot({
  id: 'captain',
  name: 'Medium',
  desc: 'Steady macro and timed pushes',
  avatar: 'bears:shaman',
  onStep(ctx) {
    const ai = brain(ctx);
    // an average player: acts every second
    if (ctx.tick % 20) return;

    ai.economy({ workers: 44, bases: 3 });
    ai.scout();
    ai.attack({ supply: 44, after: 200 });
    ai.autopilot();
  },
});
