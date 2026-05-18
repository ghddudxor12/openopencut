import type { FrameRate, TimeCodeFormat } from "opencut-wasm";

const SECONDS_PER_HOUR = 3_600;
const SECONDS_PER_MINUTE = 60;
const CENTISECONDS_PER_SECOND = 100;

/**
 * Integer-tick time. Mirrors `MediaTime(i64)` in `rust/crates/time/src/media_time.rs`.
 *
 * `opencut-wasm` exposes `MediaTime` as a bare `number` alias because tsify
 * collapses tuple structs. The brand here is the TS-side discipline that
 * recovers the invariant: a `MediaTime` is an integer count of ticks, and the
 * only legal way to construct one from a fractional `number` is `roundMediaTime`
 * (or `mediaTimeFromSeconds`, which rounds inside the wasm boundary).
 *
 * Reading is free — `MediaTime` is assignable to `number`. Writing is gated —
 * a bare `number` is not assignable to `MediaTime`.
 */
export type MediaTime = number & { readonly __mediaTime: unique symbol };

export const TICKS_PER_SECOND = 120_000;
const TICKS_PER_CENTISECOND = TICKS_PER_SECOND / CENTISECONDS_PER_SECOND;

function isMediaTime(value: number): value is MediaTime {
	return Number.isInteger(value);
}

function requireMediaTime({
	value,
	context,
}: {
	value: number;
	context: string;
}): MediaTime {
	if (!isMediaTime(value)) {
		throw new Error(`${context}: expected an integer tick count, got ${value}`);
	}
	return value;
}

export const ZERO_MEDIA_TIME = requireMediaTime({
	value: 0,
	context: "ZERO_MEDIA_TIME",
});

export function ticksPerFrame({ fps }: { fps: FrameRate }): number | null {
	if (fps.numerator <= 0 || fps.denominator <= 0) {
		return null;
	}

	const numerator = TICKS_PER_SECOND * fps.denominator;
	if (numerator % fps.numerator !== 0) {
		return null;
	}

	return numerator / fps.numerator;
}

function frameNumberUpperBound({ fps }: { fps: FrameRate }): number | null {
	if (fps.numerator <= 0 || fps.denominator <= 0) {
		return null;
	}

	return Math.ceil(fps.numerator / fps.denominator);
}

function timeToFrameRound({
	time,
	fps,
}: {
	time: MediaTime;
	fps: FrameRate;
}): number | null {
	const frameTicks = ticksPerFrame({ fps });
	if (frameTicks == null) {
		return null;
	}

	const remainder = ((time % frameTicks) + frameTicks) % frameTicks;
	const floor = Math.floor(time / frameTicks);
	return remainder * 2 >= frameTicks ? floor + 1 : floor;
}

function timeFromFrame({
	frame,
	fps,
}: {
	frame: number;
	fps: FrameRate;
}): MediaTime | null {
	const frameTicks = ticksPerFrame({ fps });
	if (frameTicks == null) {
		return null;
	}

	return requireMediaTime({
		value: frame * frameTicks,
		context: "timeFromFrame()",
	});
}

/**
 * Construct a `MediaTime` from a known-integer tick count. Use `roundMediaTime`
 * when the input may be fractional.
 */
export function mediaTime({ ticks }: { ticks: number }): MediaTime {
	return requireMediaTime({
		value: ticks,
		context: "mediaTime()",
	});
}

/**
 * Project a fractional value onto the integer-tick lattice.
 *
 * Rounds half away from zero (`-1.5 → -2`, `1.5 → 2`) and normalises `-0` to
 * `0`. The away-from-zero rule matches Rust's `.round()` and avoids the
 * `Math.round(-0.5) === -0` quirk that propagates `-0` into stored data.
 */
export function roundMediaTime({ time }: { time: number }): MediaTime {
	const roundedMagnitude = Math.round(Math.abs(time));
	if (roundedMagnitude === 0) {
		return ZERO_MEDIA_TIME;
	}
	return requireMediaTime({
		value: time < 0 ? -roundedMagnitude : roundedMagnitude,
		context: "roundMediaTime()",
	});
}

export function mediaTimeFromSeconds({
	seconds,
}: {
	seconds: number;
}): MediaTime {
	if (!Number.isFinite(seconds)) {
		throw new Error(
			`mediaTimeFromSeconds: expected a finite number of seconds, got ${seconds}`,
		);
	}

	return roundMediaTime({ time: seconds * TICKS_PER_SECOND });
}

export function mediaTimeToSeconds({ time }: { time: MediaTime }): number {
	return time / TICKS_PER_SECOND;
}

/**
 * Sum `MediaTime` values. Inputs are integer ticks, so the sum is integer too.
 */
export function addMediaTime({
	a,
	b,
}: {
	a: MediaTime;
	b: MediaTime;
}): MediaTime {
	return requireMediaTime({
		value: a + b,
		context: "addMediaTime()",
	});
}

export function subMediaTime({
	a,
	b,
}: {
	a: MediaTime;
	b: MediaTime;
}): MediaTime {
	return requireMediaTime({
		value: a - b,
		context: "subMediaTime()",
	});
}

export function maxMediaTime({
	a,
	b,
}: {
	a: MediaTime;
	b: MediaTime;
}): MediaTime {
	return a > b ? a : b;
}

export function minMediaTime({
	a,
	b,
}: {
	a: MediaTime;
	b: MediaTime;
}): MediaTime {
	return a < b ? a : b;
}

export function clampMediaTime({
	time,
	min,
	max,
}: {
	time: MediaTime;
	min: MediaTime;
	max: MediaTime;
}): MediaTime {
	if (time < min) return min;
	if (time > max) return max;
	return time;
}

export function roundFrameTime({
	time,
	fps,
}: {
	time: MediaTime;
	fps: FrameRate;
}): MediaTime {
	const frame = timeToFrameRound({ time, fps });
	if (frame == null) {
		return time;
	}

	return timeFromFrame({ frame, fps }) ?? time;
}

export function roundFrameTicks({
	ticks,
	fps,
}: {
	ticks: number;
	fps: FrameRate;
}): number {
	const roundedTime = roundFrameTime({
		time: roundMediaTime({ time: ticks }),
		fps,
	});
	return roundedTime;
}

export function snapSeekMediaTime({
	time,
	duration,
	fps,
}: {
	time: MediaTime;
	duration: MediaTime;
	fps: FrameRate;
}): MediaTime {
	return clampMediaTime({
		time: roundFrameTime({ time, fps }),
		min: ZERO_MEDIA_TIME,
		max: duration,
	});
}

export function lastFrameMediaTime({
	duration,
	fps,
}: {
	duration: MediaTime;
	fps: FrameRate;
}): MediaTime {
	if (duration <= ZERO_MEDIA_TIME) {
		return ZERO_MEDIA_TIME;
	}

	const frameTicks = ticksPerFrame({ fps });
	if (frameTicks == null) {
		return duration;
	}

	return requireMediaTime({
		value: Math.floor((duration - 1) / frameTicks) * frameTicks,
		context: "lastFrameMediaTime()",
	});
}

export function parseMediaTimecode({
	timeCode,
	format,
	fps,
}: {
	timeCode: string;
	format: TimeCodeFormat;
	fps: FrameRate;
}): MediaTime | null {
	const trimmedTimeCode = timeCode.trim();
	if (trimmedTimeCode.length === 0) {
		return null;
	}

	const numericParts: number[] = [];
	for (const part of trimmedTimeCode.split(":")) {
		if (!/^\d+$/.test(part)) {
			return null;
		}

		numericParts.push(Number(part));
	}

	if (format === "MM:SS") {
		const [minutes, seconds] = numericParts;
		if (
			numericParts.length !== 2 ||
			minutes == null ||
			seconds == null ||
			seconds >= SECONDS_PER_MINUTE
		) {
			return null;
		}

		return mediaTime({
			ticks: (minutes * SECONDS_PER_MINUTE + seconds) * TICKS_PER_SECOND,
		});
	}

	const [hours, minutes, seconds, subsecond] = numericParts;
	if (
		hours == null ||
		minutes == null ||
		seconds == null ||
		minutes >= SECONDS_PER_MINUTE ||
		seconds >= SECONDS_PER_MINUTE
	) {
		return null;
	}

	const baseTicks =
		(hours * SECONDS_PER_HOUR + minutes * SECONDS_PER_MINUTE + seconds) *
		TICKS_PER_SECOND;

	if (format === "HH:MM:SS") {
		if (numericParts.length !== 3) {
			return null;
		}

		return mediaTime({ ticks: baseTicks });
	}

	if (subsecond == null || numericParts.length !== 4) {
		return null;
	}

	if (format === "HH:MM:SS:CS") {
		if (subsecond >= CENTISECONDS_PER_SECOND) {
			return null;
		}

		return mediaTime({
			ticks: baseTicks + subsecond * TICKS_PER_CENTISECOND,
		});
	}

	if (format === "HH:MM:SS:FF") {
		const frameLimit = frameNumberUpperBound({ fps });
		if (frameLimit == null || subsecond >= frameLimit) {
			return null;
		}

		const frameTicks = timeFromFrame({ frame: subsecond, fps });
		if (frameTicks == null) {
			return null;
		}

		return mediaTime({ ticks: baseTicks + frameTicks });
	}

	return null;
}
