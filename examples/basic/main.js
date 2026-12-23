import {
    PersistentParallel, Parallel, Sequence, Wait, WaitFor, Execute, Ease, Progress,
    easeOutBack, easeInOutCubic, easeOutBounce, easeInQuad,
} from '../../src/index.js';

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

// The main task of the scene. It never finishes: everything else is added to it.
const tasks = new PersistentParallel();

let shapes = [];
let message = '';
let flash = 0;

// Stands in for a real asset: replace it with your loader.
const loadColor = (color, ms) => new Promise((resolve) => setTimeout(() => resolve(color), ms));

function start() {
    tasks.clear();
    shapes = [];
    flash = 0;
    message = 'Loading...';

    const load = (index, color, ms) => new WaitFor(
        () => loadColor(color, ms),
        (loaded) => { shapes[index] = { color: loaded, x: 200 + index * 200, y: 225, size: 0, angle: 0 }; },
    );

    tasks.add(new Sequence(
        new Parallel(load(0, '#d62828', 300), load(1, '#f4b400', 900), load(2, '#1d4e89', 600)),
        new Execute(() => {
            message = '';
            tasks.add(...shapes.map(intro));
        }),
        new Wait(1.5),
        new Progress(0.4, (k) => { flash = 1 - k; }),
    ));
}

function intro(shape, index) {
    return new Sequence(
        new Wait(index * 0.2),
        new Ease(0.6, shape, { size: 100 }, easeOutBack),
        new Execute(() => tasks.add(loop(shape, index))),
    );
}

function loop(shape, index) {
    return new Sequence(
        new Wait(0.3 + index * 0.15),
        new Parallel(
            new Ease(0.8, shape, { angle: shape.angle + Math.PI / 2 }, easeInOutCubic),
            new Sequence(
                new Ease(0.3, shape, { y: 120 }, easeInOutCubic),
                new Ease(0.2, shape, { y: 160 }, easeInQuad),
                new Ease(0.5, shape, { y: 225 }, easeOutBounce),
            ),
        ),
        new Execute(() => tasks.add(loop(shape, index))),
    );
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = `rgba(244, 180, 0, ${flash * 0.5})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (const shape of shapes) {
        if (!shape) continue;
        ctx.save();
        ctx.translate(shape.x, shape.y);
        ctx.rotate(shape.angle);
        ctx.fillStyle = shape.color;
        ctx.fillRect(-shape.size / 2, -shape.size / 2, shape.size, shape.size);
        ctx.restore();
    }

    ctx.fillStyle = '#1b1b1b';
    ctx.font = '600 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(message, canvas.width / 2, 390);
}

let paused = false;
const speed = document.getElementById('speed');
document.getElementById('restart').addEventListener('click', start);
document.getElementById('pause').addEventListener('click', (event) => {
    paused = !paused;
    event.target.textContent = paused ? 'Resume' : 'Pause';
});

let last = performance.now();
function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (!paused) tasks.update(dt * speed.value);
    draw();
    requestAnimationFrame(frame);
}

start();
requestAnimationFrame(frame);
