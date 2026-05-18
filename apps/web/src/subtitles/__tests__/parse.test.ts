import { describe, expect, test } from "bun:test";
import { parseSubtitleFile } from "@/subtitles/parse";

describe("parseSubtitleFile", () => {
	test("parses WebVTT cues with optional cue ids and settings", () => {
		const result = parseSubtitleFile({
			fileName: "captions.vtt",
			input: `WEBVTT

intro
00:00:01.000 --> 00:00:03.500 align:center
Hello world

00:00:04.000 --> 00:00:05.250
Second line`,
		});

		expect(result.captions).toEqual([
			{
				text: "Hello world",
				startTime: 1,
				duration: 2.5,
			},
			{
				text: "Second line",
				startTime: 4,
				duration: 1.25,
			},
		]);
		expect(result.skippedCueCount).toBe(0);
		expect(result.warnings).toEqual([]);
	});

	test("strips unsupported WebVTT tags and decodes common entities", () => {
		const result = parseSubtitleFile({
			fileName: "captions.vtt",
			input: `WEBVTT

00:00.500 --> 00:02.000
<v Narrator>Hello &amp; welcome &quot;friend&quot; &#39;again&#39;</v>`,
		});

		expect(result.captions).toEqual([
			{
				text: "Hello & welcome \"friend\" 'again'",
				startTime: 0.5,
				duration: 1.5,
			},
		]);
		expect(result.warnings).toEqual([
			"Stripped unsupported WebVTT cue tags from 1 subtitle cue(s).",
		]);
	});

	test("parses WebVTT cues beyond two-digit hour marks", () => {
		const result = parseSubtitleFile({
			fileName: "long.vtt",
			input: `WEBVTT

100:00:00.000 --> 100:00:02.000
Long program caption`,
		});

		expect(result.captions).toEqual([
			{
				text: "Long program caption",
				startTime: 360_000,
				duration: 2,
			},
		]);
		expect(result.skippedCueCount).toBe(0);
	});

	test("skips malformed WebVTT blocks without blocking valid cues", () => {
		const result = parseSubtitleFile({
			fileName: "captions.vtt",
			input: `WEBVTT

NOTE this block is ignored
These words are not captions

not a cue

00:00:03.000 --> 00:00:02.000
Backwards

00:00:04.000 --> 00:00:05.000
Valid`,
		});

		expect(result.captions).toEqual([
			{
				text: "Valid",
				startTime: 4,
				duration: 1,
			},
		]);
		expect(result.skippedCueCount).toBe(2);
	});

	test("rejects WebVTT timestamps with out-of-range minutes or seconds", () => {
		const result = parseSubtitleFile({
			fileName: "captions.vtt",
			input: `WEBVTT

00:99:00.000 --> 00:99:05.000
Invalid minutes

00:00:61.000 --> 00:00:62.000
Invalid seconds

00:01:00.000 --> 00:01:02.000
Valid`,
		});

		expect(result.captions).toEqual([
			{
				text: "Valid",
				startTime: 60,
				duration: 2,
			},
		]);
		expect(result.skippedCueCount).toBe(2);
	});

	test("rejects SRT timestamps with out-of-range minutes or seconds", () => {
		const result = parseSubtitleFile({
			fileName: "captions.srt",
			input: `1
00:99:00,000 --> 00:99:05,000
Invalid minutes

2
00:00:61,000 --> 00:00:62,000
Invalid seconds

3
00:01:00,000 --> 00:01:02,000
Valid`,
		});

		expect(result.captions).toEqual([
			{
				text: "Valid",
				startTime: 60,
				duration: 2,
			},
		]);
		expect(result.skippedCueCount).toBe(2);
	});

	test("reports supported formats when subtitle extension is unsupported", () => {
		expect(() =>
			parseSubtitleFile({
				fileName: "captions.txt",
				input: "",
			}),
		).toThrow("Unsupported subtitle format. Import SRT, ASS, or VTT.");
	});
});
