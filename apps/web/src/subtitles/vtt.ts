import type { ParseSubtitleResult, SubtitleCue } from "./types";

const TIMESTAMP_SEPARATOR = /\s*-->\s*/;
const TIMESTAMP_LINE_PATTERN =
	/^((?:\d{2,}:)?\d{2}:\d{2}\.\d{1,3})\s*-->\s*((?:\d{2,}:)?\d{2}:\d{2}\.\d{1,3})(?:\s+.*)?$/;
const IGNORED_BLOCK_PREFIXES = ["NOTE", "STYLE", "REGION"];

export function parseVtt({ input }: { input: string }): ParseSubtitleResult {
	const normalized = input.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
	if (!normalized) {
		return {
			captions: [],
			skippedCueCount: 0,
			warnings: [],
		};
	}

	const blocks = normalized.split(/\n{2,}/);
	const cues: SubtitleCue[] = [];
	let skippedCueCount = 0;
	let strippedTagCueCount = 0;

	for (const block of blocks) {
		const lines = block
			.split("\n")
			.map((line) => line.trim())
			.filter((line) => line.length > 0);

		if (lines.length === 0 || isVttHeader({ line: lines[0] })) {
			continue;
		}

		if (isIgnoredBlock({ line: lines[0] })) {
			continue;
		}

		const timestampIndex = lines.findIndex((line) =>
			TIMESTAMP_LINE_PATTERN.test(line),
		);
		if (timestampIndex === -1) {
			skippedCueCount += 1;
			continue;
		}

		const timestampLine = lines[timestampIndex];
		const [rawStart, rawEnd] = timestampLine.split(TIMESTAMP_SEPARATOR);
		if (!rawStart || !rawEnd) {
			skippedCueCount += 1;
			continue;
		}

		const startTime = parseVttTimestamp({ input: rawStart });
		const endTime = parseVttTimestamp({
			input: rawEnd.trim().split(/\s+/)[0] ?? "",
		});
		const duration = endTime - startTime;
		if (
			!Number.isFinite(startTime) ||
			!Number.isFinite(endTime) ||
			duration <= 0
		) {
			skippedCueCount += 1;
			continue;
		}

		const strippedText = stripVttText({
			input: lines.slice(timestampIndex + 1).join("\n"),
		});
		strippedTagCueCount += strippedText.hadTags ? 1 : 0;
		if (!strippedText.text) {
			skippedCueCount += 1;
			continue;
		}

		cues.push({
			text: strippedText.text,
			startTime,
			duration,
		});
	}

	return {
		captions: cues,
		skippedCueCount,
		warnings:
			strippedTagCueCount > 0
				? [
						`Stripped unsupported WebVTT cue tags from ${strippedTagCueCount} subtitle cue(s).`,
					]
				: [],
	};
}

function isVttHeader({ line }: { line: string }): boolean {
	return line.startsWith("WEBVTT");
}

function isIgnoredBlock({ line }: { line: string }): boolean {
	return IGNORED_BLOCK_PREFIXES.some(
		(prefix) => line === prefix || line.startsWith(`${prefix} `),
	);
}

function parseVttTimestamp({ input }: { input: string }): number {
	const parts = input.trim().split(":");
	if (parts.length !== 2 && parts.length !== 3) {
		return Number.NaN;
	}

	const secondsPart = parts.at(-1);
	if (!secondsPart) {
		return Number.NaN;
	}

	const [seconds, milliseconds] = secondsPart.split(".");
	if (
		!seconds ||
		!milliseconds ||
		!/^\d+$/.test(seconds) ||
		!/^\d{1,3}$/.test(milliseconds)
	) {
		return Number.NaN;
	}

	const hourPart = parts.length === 3 ? parts[0] : "0";
	const minutePart = parts[parts.length - 2];
	if (!/^\d+$/.test(hourPart) || !/^\d{2}$/.test(minutePart)) {
		return Number.NaN;
	}

	const hours = Number.parseInt(hourPart, 10);
	const minutes = Number.parseInt(minutePart, 10);
	const parsedSeconds = Number.parseInt(seconds, 10);
	const parsedMilliseconds = Number.parseInt(milliseconds.padEnd(3, "0"), 10);

	if (
		!Number.isFinite(hours) ||
		!Number.isFinite(minutes) ||
		!Number.isFinite(parsedSeconds) ||
		!Number.isFinite(parsedMilliseconds)
	) {
		return Number.NaN;
	}
	if (minutes >= 60 || parsedSeconds >= 60) {
		return Number.NaN;
	}

	return (
		hours * 3600 + minutes * 60 + parsedSeconds + parsedMilliseconds / 1000
	);
}

function stripVttText({ input }: { input: string }): {
	text: string;
	hadTags: boolean;
} {
	const hadTags = /<[^>]+>/.test(input);
	const text = input
		.replace(/<[^>]+>/g, "")
		.replace(/&amp;/g, "&")
		.replace(/&lt;/g, "<")
		.replace(/&gt;/g, ">")
		.replace(/&quot;/g, "\"")
		.replace(/&apos;/g, "'")
		.replace(/&nbsp;/g, " ")
		.replace(/&#x([0-9a-fA-F]+);/g, (_match, value: string) =>
			decodeNumericEntity({ value, radix: 16 }),
		)
		.replace(/&#([0-9]+);/g, (_match, value: string) =>
			decodeNumericEntity({ value, radix: 10 }),
		)
		.trim();

	return {
		text,
		hadTags,
	};
}

function decodeNumericEntity({
	value,
	radix,
}: {
	value: string;
	radix: 10 | 16;
}): string {
	const codePoint = Number.parseInt(value, radix);
	if (!Number.isFinite(codePoint)) {
		return "";
	}

	try {
		return String.fromCodePoint(codePoint);
	} catch {
		return "";
	}
}
