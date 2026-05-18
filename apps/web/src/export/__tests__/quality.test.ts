import { describe, expect, test } from "bun:test";
import {
	estimateExportSizeBytes,
	formatFileSize,
	formatBitrateMbps,
	getExportFrameCount,
	getExportFrameTime,
	resolveExportAudioBitrate,
	resolveExportVideoBitrate,
} from "@/export/quality";

const fps30 = { numerator: 30, denominator: 1 };
const fps60 = { numerator: 60, denominator: 1 };

describe("export quality helpers", () => {
	test("scales video bitrate by resolution and frame rate", () => {
		const high1080p30 = resolveExportVideoBitrate({
			width: 1920,
			height: 1080,
			fps: fps30,
			format: "mp4",
			quality: "high",
		});
		const high4k60 = resolveExportVideoBitrate({
			width: 3840,
			height: 2160,
			fps: fps60,
			format: "mp4",
			quality: "high",
		});

		expect(high1080p30).toBe(12_000_000);
		expect(high4k60).toBe(96_000_000);
	});

	test("uses lower vp9 bitrate for matching visual quality", () => {
		const mp4 = resolveExportVideoBitrate({
			width: 1920,
			height: 1080,
			fps: fps30,
			format: "mp4",
			quality: "medium",
		});
		const webm = resolveExportVideoBitrate({
			width: 1920,
			height: 1080,
			fps: fps30,
			format: "webm",
			quality: "medium",
		});

		expect(webm).toBeLessThan(mp4);
	});

	test("keeps very short exports at one frame", () => {
		expect(getExportFrameCount({ duration: 1, ticksPerFrame: 4000 })).toBe(1);
		expect(getExportFrameTime({ frameIndex: 0, duration: 1, ticksPerFrame: 4000 })).toBe(0);
	});

	test("formats and resolves audio bitrate", () => {
		expect(resolveExportAudioBitrate({ quality: "high" })).toBe(192_000);
		expect(formatBitrateMbps({ bitrate: 12_000_000 })).toBe("12 Mbps");
		expect(formatBitrateMbps({ bitrate: 8_000_000 })).toBe("8.0 Mbps");
	});

	test("estimates export size from selected bitrates", () => {
		const bytes = estimateExportSizeBytes({
			durationSeconds: 60,
			videoBitrate: 12_000_000,
			audioBitrate: 192_000,
		});

		expect(bytes).toBe(91_440_000);
		expect(formatFileSize({ bytes })).toBe("87 MB");
		expect(formatFileSize({ bytes: 0 })).toBe("0 B");
	});
});
