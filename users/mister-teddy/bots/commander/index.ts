import { brain } from '@slopwar/ai/v1';
import { defineBot } from '@slopwar/api';

export default defineBot({
  id: 'commander',
  name: 'Hard',
  desc: 'Macro, tech, counter, push',
  avatar: 'bears:iron-kodiak',
  onStep(ctx) {
    const ai = brain(ctx);
    const minutes = ctx.time / 60;

    ai.economy({ workers: 70, bases: 4 });
    ai.scout();
    ai.defend({ towers: minutes > 10 ? 3 : minutes > 4.5 ? 1 : 0, workers: true });
    ai.attack({ supply: 60, after: 180 });
    ai.autopilot();
  },
});
