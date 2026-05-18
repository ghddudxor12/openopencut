import type { FrameRate } from "opencut-wasm";
import { frameRateToFloat } from "@/fps/utils";
import type { ExportFormat, ExportQuality } from "./index";

const REFERENCE_PIXELS = 1920 * 1080;
const REFERENCE_FPS = 30;

const REFERENCE_VIDEO_BITRATE: Record<ExportQuality, number> = {
	low: 4_000_000,
	medium: 8_000_000,
	high: 12_000_000,
	very_high: 20_000_000,
};

const AUDIO_BITRATE: Record<ExportQuality, number> = {
	low: 96_000,
	medium: 160_000,
	high: 192_000,
	very_high: 256_000,
};

const CODEC_EFFICIENCY: Record<ExportFormat, number> = {
	mp4: 1,
	webm: 0.8,
};

export function resolveExportVideoBitrate({
	width,
	height,
	fps,
	format,
	quality,
}: {
	width: number;
	height: number;
	fps: FrameRate;
	format: ExportFormat;
	quality: ExportQuality;
}): number {
	const pixelScale = Math.max(width * height, 1) / REFERENCE_PIXELS;
	const fpsScale = Math.max(frameRateToFloat(fps), 1) / REFERENCE_FPS;
	const bitrate =
		REFERENCE_VIDEO_BITRATE[quality] *
		pixelScale *
		fpsScale *
		CODEC_EFFICIENCY[format];

	return Math.round(Math.min(Math.max(bitrate, 1_500_000), 120_000_000));
}

export function resolveExportAudioBitrate({
	quality,
}: {
	quality: ExportQuality;
}): number {
	return AUDIO_BITRATE[quality];
}

export function getExportFrameCount({
	duration,
	ticksPerFrame,
}: {
	duration: number;
	ticksPerFrame: number;
}): number {
	if (duration <= 0 || ticksPerFrame <= 0) {
		return 0;
	}

	return Math.max(1, Math.ceil(duration / ticksPerFrame));
}

export function getExportFrameTime({
	frameIndex,
	duration,
	ticksPerFrame,
}: {
	frameIndex: number;
	duration: number;
	ticksPerFrame: number;
}): number {
	if (duration <= 0) {
		return 0;
	}

	return Math.min(frameIndex * ticksPerFrame, Math.max(duration - 1, 0));
}

export function formatBitrateMbps({ bitrate }: { bitrate: number }): string {
	const mbps = bitrate / 1_000_000;
	const formatted = mbps >= 10 ? mbps.toFixed(0) : mbps.toFixed(1);
	return `${formatted} Mbps`;
}

export function estimateExportSizeBytes({
	durationSeconds,
	videoBitrate,
	audioBitrate = 0,
}: {
	durationSeconds: number;
	videoBitrate: number;
	audioBitrate?: number;
}): number {
	if (durationSeconds <= 0) {
		return 0;
	}

	const totalBitrate = Math.max(videoBitrate, 0) + Math.max(audioBitrate, 0);
	return Math.ceil((durationSeconds * totalBitrate) / 8);
}

export function formatFileSize({ bytes }: { bytes: number }): string {
	if (bytes <= 0) {
		return "0 B";
	}

	const units = ["B", "KB", "MB", "GB"] as const;
	let value = bytes;
	let unitIndex = 0;

	while (value >= 1024 && unitIndex < units.length - 1) {
		value /= 1024;
		unitIndex += 1;
	}

	const formatted = value >= 10 || unitIndex === 0 ? value.toFixed(0) : value.toFixed(1);
	return `${formatted} ${units[unitIndex]}`;
}
