import { describe, expect, test } from "bun:test";
import {
	TICKS_PER_SECOND,
	lastFrameMediaTime,
	mediaTime,
	mediaTimeFromSeconds,
	mediaTimeToSeconds,
	parseMediaTimecode,
	roundFrameTime,
	snapSeekMediaTime,
	ticksPerFrame,
} from "@/wasm";

describe("media-time", () => {
	test("converts between seconds and integer ticks", () => {
		const time = mediaTimeFromSeconds({ seconds: 1.5 });

		expect(time).toBe(mediaTime({ ticks: 180_000 }));
		expect(mediaTimeToSeconds({ time })).toBe(1.5);
		expect(TICKS_PER_SECOND).toBe(120_000);
	});

	test("rounds and clamps to frame boundaries", () => {
		const fps = { numerator: 30, denominator: 1 };
		const duration = mediaTimeFromSeconds({ seconds: 10 });

		expect(
			roundFrameTime({
				time: mediaTimeFromSeconds({ seconds: 1.26 }),
				fps,
			}),
		).toBe(mediaTime({ ticks: 152_000 }));
		expect(lastFrameMediaTime({ duration, fps })).toBe(
			mediaTime({ ticks: 1_196_000 }),
		);
		expect(
			snapSeekMediaTime({
				time: mediaTimeFromSeconds({ seconds: 10.01 }),
				duration,
				fps,
			}),
		).toBe(duration);
	});

	test("parses centisecond and frame timecodes", () => {
		const fps = { numerator: 30, denominator: 1 };

		expect(
			parseMediaTimecode({
				timeCode: "01:02:03:45",
				format: "HH:MM:SS:CS",
				fps,
			}),
		).toBe(mediaTimeFromSeconds({ seconds: 3_723.45 }));
		expect(
			parseMediaTimecode({
				timeCode: "00:00:01:15",
				format: "HH:MM:SS:FF",
				fps,
			}),
		).toBe(mediaTimeFromSeconds({ seconds: 1.5 }));
		expect(
			parseMediaTimecode({
				timeCode: "00:00:01:30",
				format: "HH:MM:SS:FF",
				fps,
			}),
		).toBeNull();
	});

	test("parses MM:SS timecodes and rejects out-of-range fields", () => {
		const fps = { numerator: 30, denominator: 1 };

		expect(
			parseMediaTimecode({
				timeCode: "01:05",
				format: "MM:SS",
				fps,
			}),
		).toBe(mediaTimeFromSeconds({ seconds: 65 }));
		expect(
			parseMediaTimecode({
				timeCode: "99:99:99.999",
				format: "HH:MM:SS",
				fps,
			}),
		).toBeNull();
	});

	test("exposes canonical frame tick calculation", () => {
		expect(ticksPerFrame({ fps: { numerator: 24_000, denominator: 1001 } })).toBe(
			5005,
		);
		expect(ticksPerFrame({ fps: { numerator: 29, denominator: 1 } })).toBeNull();
	});

	test("keeps direct tick construction strict", () => {
		expect(() => mediaTime({ ticks: 2.5 })).toThrow(
			"expected an integer tick count",
		);
	});
});
