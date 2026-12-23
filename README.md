# TasksJS

Small **tasks for JavaScript game loops**. Write loading, waits, animations and cutscenes from top to bottom, without scattering them across async functions and events.

A task is an object with `update(dt)` and `done`. That is the whole idea.

## Features

- 🛠 **Simple API**: `Sequence`, `Parallel`, `Wait`, `Execute`, `Ease` and a few more.
- 🎮 **Runs in your loop**: Pause, slow down or stop everything through `dt`.
- ⏱ **Same timing at any frame rate**: Leftover time goes to the next task.
- ⚡ **Light**: No dependencies, tree-shakeable, and `update` creates no garbage while tasks run.
- 📦 **Works with anything**: PixiJS, Three.js, canvas, the DOM.

## Installation

```bash
npm install @fhgfillol/tasksjs
```

## Quick Start

```javascript
import {
  PersistentParallel, Sequence, Parallel, Wait, WaitFor, Execute, Ease, easeOutBack,
} from '@fhgfillol/tasksjs';

// The main task of the scene. It never finishes.
const tasks = new PersistentParallel();

const hero = { x: 0, scale: 0, image: null };

tasks.add(new Sequence(
  new WaitFor(() => loadImage('hero.png'), (image) => { hero.image = image; }),
  new Parallel(
    new Ease(0.5, hero, { scale: 1 }, easeOutBack),
    new Ease(1, hero, { x: 200 }),
  ),
  new Wait(0.3),
  new Execute(() => console.log('Ready!')),
));

let last = performance.now();
function gameLoop(now) {
  const dt = (now - last) / 1000;
  last = now;
  tasks.update(dt);
  requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);
```

`loadImage` is any function that returns a promise. Times use the same unit as `dt`: seconds here.

## One main task per scene

Give each scene a `PersistentParallel` and add everything else to it. It stays alive when it is empty, and cancelling it stops everything the scene started.

```javascript
class Scene {
  constructor() {
    this.tasks = new PersistentParallel();
  }

  update(dt) {
    this.tasks.update(dt); // do not call it and the scene is paused
  }

  restart() {
    this.tasks.clear(); // stops the current tasks, ready for new ones
  }

  destroy() {
    this.tasks.cancel(); // stops everything for good
  }
}
```

## Tasks

| Task | What it does |
| --- | --- |
| `Sequence(...tasks)` | Runs tasks one after another. |
| `Parallel(...tasks)` | Runs tasks at the same time, in the order they were added. Ends when all of them end. |
| `PersistentParallel(...tasks)` | A `Parallel` that never ends. |
| `Wait(time)` | Waits. |
| `WaitUntil(predicate)` | Waits until `predicate()` returns true. |
| `WaitFor(start, onDone, onError)` | Calls `start()` and waits for its promise. |
| `Execute(func)` | Calls `func()` once. |
| `Ease(time, target, to, easing)` | Moves numeric properties of `target` to the values in `to`. |
| `Progress(time, func, easing)` | Calls `func(k)` on every update, with `k` going from 0 to 1. |

Every task has `done` and `cancel()`. Groups also have `add(...tasks)` and `clear()`.

- A task runs once. Create a new one to repeat it.
- Tasks added to a group during its update start on the next one.
- `WaitFor` calls back inside `update`, so a load never changes your game in the middle of a frame. If it fails, the sequence goes on: use `onError`, or check `failed` and `error`. Without `onError`, the error is logged to the console.

## Easings

`linear` (default), `smoothstep`, and `easeIn`, `easeOut` and `easeInOut` versions of `Quad`, `Cubic`, `Quart`, `Quint`, `Sine`, `Expo`, `Circ`, `Elastic`, `Back` and `Bounce`. For example, `easeOutBounce`.

An easing is just a function, so you can pass your own:

```javascript
new Ease(1, sprite, { x: 100 }, (t) => t * t);
```

## Your own tasks

Extend `Task`, override `update` and set `done`:

```javascript
import { Task } from '@fhgfillol/tasksjs';

class FollowTarget extends Task {
  constructor(enemy, target) {
    super();
    this.enemy = enemy;
    this.target = target;
  }

  update(dt) {
    this.enemy.x += (this.target.x - this.enemy.x) * dt;
    if (Math.abs(this.target.x - this.enemy.x) < 1) this.done = true;
  }
}
```

If your task knows how much of `dt` it did not use, set `this.rest` before finishing and the next task in the sequence gets that time.

## Example

```bash
git clone https://github.com/fhgfillol/tasksjs.git
cd tasksjs
npm install
npm run example
```

## Contributing

Contributions are welcome! Fork the repo, make changes, run `npm test`, and submit a pull request.

## Support

Love TasksJS? Help keep it alive:
- ⭐ Star this repository on [GitHub](https://github.com/fhgfillol/tasksjs)!
- ☕ [Support me on Ko-fi](https://ko-fi.com/fhgfillol)
- ☕ [Buy me a coffee](https://buymeacoffee.com/fhgfillol)

## License

MIT License
