import { brain } from '@slopwar/ai/v1';
import { defineBot } from '@slopwar/api';

export default defineBot({
  id: 'cadet',
  name: 'Easy',
  desc: 'Slow build, one big wave',
  avatar: 'bears:prowler',
  onStep(ctx) {
    const ai = brain(ctx);
    // a slow player: acts every 2 seconds
    if (ctx.tick % 40) return;

    ai.economy({ workers: 18, bases: 2 });
    ai.attack({ supply: 24, after: 480, allIn: true });
    ai.autopilot();
  },
});
