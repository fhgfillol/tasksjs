// TasksJS: small tasks for game loops. No async, no events, just update(dt).

/**
 * Base class. Override update(dt) and set `done` when finished.
 * `rest` is the part of dt the task did not use; Sequence hands it to the next task.
 */
export class Task {
    constructor() {
        this.done = false;
        this.rest = 0;
    }

    update(dt) { }

    /** Stops the task for good. It will not be updated again. */
    cancel() {
        this.done = true;
    }
}

/** Base for tasks that run other tasks. Tasks added during an update start on the next one. */
export class Group extends Task {
    constructor(...tasks) {
        super();
        this.tasks = tasks;
        this.persistent = false; // true: stays alive when it runs out of tasks
    }

    add(...tasks) {
        for (let i = 0; i < tasks.length; i++) this.tasks.push(tasks[i]);
    }

    /** Cancels every task but keeps the group usable. */
    clear() {
        const tasks = this.tasks;
        for (let i = tasks.length - 1; i >= 0; i--) {
            if (!tasks[i].done) tasks[i].cancel();
        }
    }

    cancel() {
        if (this.done) return;
        this.done = true;
        this.clear();
    }
}

/** Runs all its tasks at the same time, in the order they were added. */
export class Parallel extends Group {
    update(dt) {
        if (this.done) return;

        const tasks = this.tasks;
        const count = tasks.length;
        let rest = dt;
        let finished = false;

        for (let i = 0; i < count; i++) {
            const task = tasks[i];
            if (!task.done) {
                task.update(dt);
                if (this.done) return; // cancelled from inside
                if (task.done && task.rest < rest) rest = task.rest;
            }
            if (task.done) finished = true;
        }

        // Remove finished tasks in place: keeps the order and creates no garbage.
        if (finished) {
            let kept = 0;
            for (let i = 0; i < tasks.length; i++) {
                if (!tasks[i].done) tasks[kept++] = tasks[i];
            }
            tasks.length = kept;
        }

        if (tasks.length === 0 && !this.persistent) {
            this.rest = rest;
            this.done = true;
        }
    }
}

/** A Parallel that never finishes. Use one as the main task of each scene. */
export class PersistentParallel extends Parallel {
    constructor(...tasks) {
        super(...tasks);
        this.persistent = true;
    }
}

/** Runs its tasks one after another. Time left over by a task goes to the next one. */
export class Sequence extends Group {
    update(dt) {
        if (this.done) return;

        const tasks = this.tasks;
        let rest = dt;

        for (let count = tasks.length; count > 0; count--) {
            const task = tasks[0];
            if (!task.done) {
                task.update(rest);
                if (this.done || !task.done) return;
                rest = task.rest;
            }
            tasks.shift();
        }

        if (tasks.length === 0 && !this.persistent) {
            this.rest = rest;
            this.done = true;
        }
    }
}

/** Waits `time`, in the same unit as dt. */
export class Wait extends Task {
    constructor(time) {
        super();
        this.time = time;
    }

    update(dt) {
        this.time -= dt;
        if (this.time <= 0) {
            this.rest = -this.time;
            this.done = true;
        }
    }
}

/** Waits until predicate() returns true. */
export class WaitUntil extends Task {
    constructor(predicate) {
        super();
        this.predicate = predicate;
    }

    update(dt) {
        if (this.predicate()) this.done = true;
    }
}

/** Calls func() once. Takes no time. */
export class Execute extends Task {
    constructor(func) {
        super();
        this.func = func;
    }

    update(dt) {
        this.rest = dt;
        this.done = true;
        this.func();
    }
}

/**
 * Calls start() and waits for the promise it returns.
 * The callbacks run inside update(), never in the middle of a frame.
 */
export class WaitFor extends Task {
    constructor(start, onDone = null, onError = null) {
        super();
        this.start = start;
        this.onDone = onDone;
        this.onError = onError;
        this.result = undefined;
        this.error = undefined;
        this.failed = false;
        this.state = 0; // 0: not started, 1: waiting, 2: settled
    }

    update(dt) {
        if (this.state === 0) {
            this.state = 1;
            new Promise((resolve) => resolve(this.start())).then(
                (result) => { this.result = result; this.state = 2; },
                (error) => { this.error = error; this.failed = true; this.state = 2; },
            );
        } else if (this.state === 2) {
            this.done = true;
            if (!this.failed) {
                if (this.onDone) this.onDone(this.result);
            } else if (this.onError) {
                this.onError(this.error);
            } else {
                console.error('[TasksJS] WaitFor failed:', this.error);
            }
        }
    }
}

/** Calls func(k) on every update for `time`, with k going from 0 to 1 through the easing. */
export class Progress extends Task {
    constructor(time, func, easing = linear) {
        super();
        this.time = time;
        this.func = func;
        this.easing = easing;
        this.elapsed = 0;
    }

    update(dt) {
        this.elapsed += dt;
        if (this.elapsed < this.time) {
            this.step(this.easing(this.elapsed / this.time));
        } else {
            this.rest = this.elapsed - this.time;
            this.done = true;
            this.step(this.easing(1));
        }
    }

    step(k) {
        this.func(k);
    }
}

/** Moves the numeric properties of `target` to the values in `to`. Starts from their values on the first update. */
export class Ease extends Progress {
    constructor(time, target, to, easing = linear) {
        super(time, null, easing);
        this.target = target;
        this.to = to;
        this.keys = Object.keys(to);
        this.from = null;
    }

    step(k) {
        const { target, to, keys } = this;
        if (this.from === null) this.from = keys.map((key) => target[key]);
        const from = this.from;

        for (let i = 0; i < keys.length; i++) {
            const key = keys[i];
            target[key] = k === 1 ? to[key] : from[i] + (to[key] - from[i]) * k;
        }
    }
}

export const linear = (t) => t;
