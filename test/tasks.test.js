import test from 'node:test';
import assert from 'node:assert/strict';
import {
    Task, Parallel, PersistentParallel, Sequence, Wait, WaitUntil, WaitFor, Execute, Progress, Ease,
} from '../src/index.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
const nextTick = () => new Promise((resolve) => setTimeout(resolve));

function run(task, dt) {
    let time = 0;
    while (!task.done && time < 100) {
        task.update(dt);
        time += dt;
    }
    return time - task.rest;
}

test('Parallel runs tasks in the order they were added', () => {
    const log = [];
    const root = new Parallel(...[1, 2, 3].map((n) => new Execute(() => log.push(n))));
    root.update(0.1);
    assert.deepEqual(log, [1, 2, 3]);
    assert.equal(root.done, true);
});

test('Sequence takes the same time at any frame rate', () => {
    for (const dt of [1 / 144, 1 / 60, 1 / 30, 0.1, 3]) {
        near(run(new Sequence(...Array.from({ length: 10 }, () => new Wait(0.25))), dt), 2.5);
    }
});

test('time left over goes through nested groups', () => {
    const box = { x: 0 };
    const seq = new Sequence(
        new Parallel(new Wait(0.5), new Sequence(new Wait(0.25), new Wait(0.5))),
        new Execute(() => { }),
        new Ease(1, box, { x: 100 }),
    );
    seq.update(1);
    near(box.x, 25);
});

test('a cancelled task never runs again', () => {
    const root = new PersistentParallel();
    const box = { x: 0 };
    const ease = new Ease(1, box, { x: 1 });
    root.add(ease);
    root.update(0.5);
    ease.cancel();
    box.x = 0;
    root.update(0.1);
    assert.equal(box.x, 0);
    assert.equal(root.tasks.length, 0);
});

test('setting done = true from outside works like cancel', () => {
    let calls = 0;
    const seq = new Sequence(new Execute(() => calls++));
    const root = new PersistentParallel(seq);
    seq.done = true;
    root.update(0.1);
    assert.equal(calls, 0);
});

test('a group can be cancelled by one of its own tasks', () => {
    for (const Type of [Parallel, Sequence, PersistentParallel]) {
        let calls = 0;
        const group = new Type(new Execute(() => group.cancel()), new Execute(() => calls++));
        group.update(0.1);
        group.update(0.1);
        assert.equal(calls, 0);
        assert.equal(group.done, true);
    }
});

test('cancel reaches the children', () => {
    const wait = new Wait(1);
    const root = new PersistentParallel(new Sequence(wait));
    root.cancel();
    assert.equal(wait.done, true);
});

test('PersistentParallel stays alive when empty, and clear keeps it usable', () => {
    const root = new PersistentParallel(new Wait(0.1));
    root.update(1);
    assert.equal(root.tasks.length, 0);
    assert.equal(root.done, false);

    let calls = 0;
    root.add(new Execute(() => calls++));
    root.clear();
    root.add(new Execute(() => calls += 10));
    root.update(0.1);
    assert.equal(calls, 10);
    assert.equal(root.done, false);
});

test('tasks added during an update start on the next one', () => {
    for (const Type of [Parallel, Sequence]) {
        const log = [];
        const group = new Type(new Execute(() => {
            log.push('a');
            group.add(new Execute(() => log.push('b')));
        }));
        group.update(0.1);
        assert.deepEqual(log, ['a']);
        assert.equal(group.done, false);
        group.update(0.1);
        assert.deepEqual(log, ['a', 'b']);
        assert.equal(group.done, true);
    }
});

test('an error does not repeat or duplicate the other tasks', () => {
    let ticks = 0;
    class Tick extends Task { update() { ticks++; } }
    const root = new PersistentParallel(
        new Execute(() => { }), new Tick(), new Execute(() => { throw new Error('boom'); }));
    assert.throws(() => root.update(0.1), /boom/);
    root.update(0.1);
    root.update(0.1);
    assert.equal(ticks, 3);
});

test('custom tasks only need update and done', () => {
    class Twice extends Task {
        n = 0;
        update() { if (++this.n === 2) this.done = true; }
    }
    let after = false;
    const seq = new Sequence(new Twice(), new Execute(() => { after = true; }));
    seq.update(0.1);
    assert.equal(after, false);
    seq.update(0.1);
    assert.equal(after, true);
});

test('WaitUntil polls its predicate', () => {
    let ready = false;
    const wait = new WaitUntil(() => ready);
    wait.update(0.1);
    assert.equal(wait.done, false);
    ready = true;
    wait.update(0.1);
    assert.equal(wait.done, true);
});

test('Ease: zero time, exact end value, start value read on the first update', () => {
    const box = { x: 5 };
    new Ease(0, box, { x: 10 }).update(0);
    assert.equal(box.x, 10);

    const ease = new Ease(1, box, { x: 0.3 });
    box.x = 0.1;
    ease.update(0.5);
    near(box.x, 0.2);
    ease.update(0.5);
    assert.equal(box.x, 0.3);
});

test('Progress calls func with the eased value', () => {
    const log = [];
    run(new Progress(1, (k) => log.push(k), (t) => t * t), 0.5);
    assert.deepEqual(log, [0.25, 1]);
});

test('WaitFor starts when reached and calls back inside update', async () => {
    let started = false;
    let got = null;
    const seq = new Sequence(
        new Wait(1),
        new WaitFor(async () => { started = true; return 'hero.png'; }, (result) => { got = result; }),
    );
    seq.update(0.5);
    assert.equal(started, false);
    seq.update(0.5);
    assert.equal(started, true);
    await nextTick();
    assert.equal(got, null);
    seq.update(0.1);
    assert.equal(got, 'hero.png');
    assert.equal(seq.done, true);
});

test('WaitFor reports failures and the sequence goes on', async () => {
    for (const start of [async () => { throw new Error('404'); }, () => { throw new Error('404'); }]) {
        let message = '';
        const wait = new WaitFor(start, null, (error) => { message = error.message; });
        const seq = new Sequence(wait);
        seq.update(0.1);
        await nextTick();
        seq.update(0.1);
        assert.equal(message, '404');
        assert.equal(wait.failed, true);
        assert.equal(seq.done, true);
    }
});

test('a cancelled WaitFor never calls back', async () => {
    let calls = 0;
    const root = new PersistentParallel(new WaitFor(async () => 1, () => calls++));
    root.update(0.1);
    root.cancel();
    await nextTick();
    root.update(0.1);
    assert.equal(calls, 0);
});
