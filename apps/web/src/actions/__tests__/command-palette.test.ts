import { describe, expect, test } from "bun:test";
import {
	filterCommandPaletteItems,
	getCommandPaletteItems,
	groupCommandPaletteItems,
} from "@/actions/command-palette";

describe("command palette", () => {
	test("includes high-frequency editing commands", () => {
		const items = getCommandPaletteItems();
		const ids = items.map((item) => item.id);

		expect(ids).toContain("split");
		expect(ids).toContain("toggle-ripple-editing");
		expect(ids).toContain("toggle-source-audio");
		expect(ids).toContain("undo");
		expect(ids).toContain("open-captions-panel");
		expect(ids).toContain("next-assets-panel");
	});

	test("filters by action id, title, and category", () => {
		const items = getCommandPaletteItems();

		expect(
			filterCommandPaletteItems({ items, query: "ripple" }).map(
				(item) => item.id,
			),
		).toEqual(["toggle-ripple-editing"]);
		expect(
			filterCommandPaletteItems({ items, query: "play pause" }).map(
				(item) => item.id,
			)[0],
		).toBe("toggle-play");
		expect(
			filterCommandPaletteItems({ items, query: "history" }).map(
				(item) => item.id,
			),
		).toEqual(["undo", "redo"]);
	});

	test("ranks direct editing matches before broader matches", () => {
		const items = getCommandPaletteItems();

		expect(
			filterCommandPaletteItems({ items, query: "split" }).map(
				(item) => item.id,
			),
		).toEqual(["split", "split-left", "split-right"]);
	});

	test("finds commands by editor-friendly aliases", () => {
		const items = getCommandPaletteItems();

		expect(
			filterCommandPaletteItems({ items, query: "blade" }).map(
				(item) => item.id,
			),
		).toEqual(["split"]);
		expect(
			filterCommandPaletteItems({ items, query: "magnet" }).map(
				(item) => item.id,
			),
		).toEqual(["toggle-snapping"]);
		expect(
			filterCommandPaletteItems({ items, query: "detach audio" }).map(
				(item) => item.id,
			),
		).toEqual(["toggle-source-audio"]);
		expect(
			filterCommandPaletteItems({ items, query: "vtt subtitles" }).map(
				(item) => item.id,
			),
		).toEqual(["open-captions-panel"]);
		expect(
			filterCommandPaletteItems({ items, query: "text presets" }).map(
				(item) => item.id,
			),
		).toEqual(["open-text-panel"]);
		expect(
			filterCommandPaletteItems({ items, query: "next panel" }).map(
				(item) => item.id,
			)[0],
		).toBe("next-assets-panel");
	});

	test("groups commands in workflow order", () => {
		const groups = groupCommandPaletteItems({
			items: filterCommandPaletteItems({
				items: getCommandPaletteItems(),
				query: "",
			}),
		});

		expect(groups[0]?.id).toBe("editing");
		expect(groups.map((group) => group.id)).toEqual([
			"editing",
			"playback",
			"navigation",
			"selection",
			"timeline",
			"history",
			"assets",
		]);
	});

	test("promotes recent commands without duplicating them", () => {
		const groups = groupCommandPaletteItems({
			items: getCommandPaletteItems(),
			recentActionIds: ["toggle-ripple-editing", "split", "split"],
		});

		expect(groups[0]).toEqual({
			id: "recent",
			items: expect.arrayContaining([
				expect.objectContaining({ id: "toggle-ripple-editing" }),
				expect.objectContaining({ id: "split" }),
			]),
		});
		expect(groups[0]?.items.map((item) => item.id)).toEqual([
			"toggle-ripple-editing",
			"split",
		]);

		const nonRecentIds = groups
			.slice(1)
			.flatMap((group) => group.items.map((item) => item.id));
		expect(nonRecentIds).not.toContain("toggle-ripple-editing");
		expect(nonRecentIds).not.toContain("split");
	});
});
