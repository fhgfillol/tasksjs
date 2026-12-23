export class Task {
    done: boolean;
    /** Part of dt the task did not use. Sequence hands it to the next task. */
    rest: number;
    update(dt: number): void;
    /** Stops the task for good. It will not be updated again. */
    cancel(): void;
}

export class Group extends Task {
    constructor(...tasks: Task[]);
    tasks: Task[];
    /** true: the group stays alive when it runs out of tasks. */
    persistent: boolean;
    add(...tasks: Task[]): void;
    /** Cancels every task but keeps the group usable. */
    clear(): void;
}

/** Runs all its tasks at the same time, in the order they were added. */
export class Parallel extends Group { }

/** A Parallel that never finishes. Use one as the main task of each scene. */
export class PersistentParallel extends Parallel { }

/** Runs its tasks one after another. */
export class Sequence extends Group { }

/** Waits `time`, in the same unit as dt. */
export class Wait extends Task {
    constructor(time: number);
    time: number;
}

/** Waits until predicate() returns true. */
export class WaitUntil extends Task {
    constructor(predicate: () => unknown);
}

/** Calls func() once. Takes no time. */
export class Execute extends Task {
    constructor(func: () => void);
}

/** Calls start() and waits for the promise it returns. Callbacks run inside update(). */
export class WaitFor<T = unknown> extends Task {
    constructor(
        start: () => T | PromiseLike<T>,
        onDone?: ((result: T) => void) | null,
        onError?: ((error: unknown) => void) | null,
    );
    result: T | undefined;
    error: unknown;
    failed: boolean;
}

export type Easing = (t: number) => number;

/** Calls func(k) on every update for `time`, with k going from 0 to 1 through the easing. */
export class Progress extends Task {
    constructor(time: number, func: (k: number) => void, easing?: Easing);
    time: number;
    elapsed: number;
}

/** Moves the numeric properties of `target` to the values in `to`. */
export class Ease<T extends object = any> extends Progress {
    constructor(time: number, target: T, to: { [K in keyof T]?: number }, easing?: Easing);
}

export const easeInBack: Easing;
export const easeInBounce: Easing;
export const easeInCirc: Easing;
export const easeInCubic: Easing;
export const easeInElastic: Easing;
export const easeInExpo: Easing;
export const easeInOutBack: Easing;
export const easeInOutBounce: Easing;
export const easeInOutCirc: Easing;
export const easeInOutCubic: Easing;
export const easeInOutElastic: Easing;
export const easeInOutExpo: Easing;
export const easeInOutQuad: Easing;
export const easeInOutQuart: Easing;
export const easeInOutQuint: Easing;
export const easeInOutSine: Easing;
export const easeInQuad: Easing;
export const easeInQuart: Easing;
export const easeInQuint: Easing;
export const easeInSine: Easing;
export const easeOutBack: Easing;
export const easeOutBounce: Easing;
export const easeOutCirc: Easing;
export const easeOutCubic: Easing;
export const easeOutElastic: Easing;
export const easeOutExpo: Easing;
export const easeOutQuad: Easing;
export const easeOutQuart: Easing;
export const easeOutQuint: Easing;
export const easeOutSine: Easing;
export const linear: Easing;
export const smoothstep: Easing;
