import {
	ACTIONS,
	type TActionCategory,
	type TActionWithOptionalArgs,
} from "@/actions";

export interface CommandPaletteItem {
	id: TActionWithOptionalArgs;
	action: TActionWithOptionalArgs;
	title: string;
	category: TActionCategory;
	keywords: string[];
}

export type CommandPaletteGroupId = TActionCategory | "recent";

export interface CommandPaletteGroup {
	id: CommandPaletteGroupId;
	items: CommandPaletteItem[];
}

export const COMMAND_PALETTE_ACTIONS = [
	"toggle-play",
	"stop-playback",
	"seek-forward",
	"seek-backward",
	"frame-step-forward",
	"frame-step-backward",
	"jump-forward",
	"jump-backward",
	"goto-start",
	"goto-end",
	"next-assets-panel",
	"previous-assets-panel",
	"split",
	"split-left",
	"split-right",
	"delete-selected",
	"copy-selected",
	"paste-copied",
	"duplicate-selected",
	"toggle-snapping",
	"toggle-ripple-editing",
	"toggle-source-audio",
	"toggle-elements-muted-selected",
	"toggle-elements-visibility-selected",
	"select-all",
	"deselect-all",
	"toggle-bookmark",
	"undo",
	"redo",
	"open-media-panel",
	"open-sounds-panel",
	"open-text-panel",
	"open-stickers-panel",
	"open-effects-panel",
	"open-captions-panel",
	"open-settings-panel",
] as const satisfies readonly TActionWithOptionalArgs[];

const CATEGORY_ORDER = [
	"editing",
	"playback",
	"navigation",
	"selection",
	"timeline",
	"history",
	"controls",
	"assets",
] as const satisfies readonly TActionCategory[];

export const COMMAND_PALETTE_CATEGORY_LABELS = {
	recent: "Recent",
	playback: "Playback",
	navigation: "Navigation",
	editing: "Editing",
	selection: "Selection",
	history: "History",
	timeline: "Timeline",
	controls: "Controls",
	assets: "Assets",
} as const satisfies Record<CommandPaletteGroupId, string>;

const COMMAND_PALETTE_KEYWORDS = {
	"toggle-play": ["pause", "resume", "preview"],
	"stop-playback": ["pause", "reset", "beginning"],
	"seek-forward": ["scrub", "advance"],
	"seek-backward": ["scrub", "rewind"],
	"frame-step-forward": ["next frame", "advance frame"],
	"frame-step-backward": ["previous frame", "prev frame"],
	"jump-forward": ["skip forward", "advance"],
	"jump-backward": ["skip backward", "rewind"],
	"goto-start": ["beginning", "home", "start"],
	"goto-end": ["finish", "end"],
	"next-assets-panel": ["next panel", "sidebar", "tab", "library"],
	"previous-assets-panel": ["previous panel", "prev panel", "sidebar", "tab", "library"],
	split: ["blade", "cut", "slice"],
	"split-left": ["trim left", "remove before", "cut left"],
	"split-right": ["trim right", "remove after", "cut right"],
	"delete-selected": ["remove", "clear"],
	"copy-selected": ["copy"],
	"paste-copied": ["paste", "insert"],
	"duplicate-selected": ["clone", "repeat"],
	"toggle-snapping": ["magnet", "snap"],
	"toggle-ripple-editing": ["ripple", "close gap"],
	"toggle-source-audio": ["extract audio", "detach audio", "separate audio"],
	"toggle-elements-muted-selected": ["mute", "audio off", "sound"],
	"toggle-elements-visibility-selected": ["hide", "show", "visibility"],
	"select-all": ["all"],
	"deselect-all": ["clear selection", "none"],
	"toggle-bookmark": ["marker", "flag"],
	undo: ["revert"],
	redo: ["repeat"],
	"open-media-panel": ["assets", "files", "imports", "library"],
	"open-sounds-panel": ["audio library", "sound effects", "music"],
	"open-text-panel": ["titles", "typography", "presets"],
	"open-stickers-panel": ["emoji", "graphics", "shapes", "flags"],
	"open-effects-panel": ["filters", "visual effects", "blur"],
	"open-captions-panel": ["subtitles", "transcript", "srt", "ass", "vtt"],
	"open-settings-panel": ["project settings", "canvas", "preferences"],
} as const satisfies Partial<Record<TActionWithOptionalArgs, readonly string[]>>;

export function getCommandPaletteItems(): CommandPaletteItem[] {
	return COMMAND_PALETTE_ACTIONS.map((action) => {
		const definition = ACTIONS[action];
		return {
			id: action,
			action,
			title: definition.description,
			category: definition.category,
			keywords: [
				action.replaceAll("-", " "),
				definition.category,
				COMMAND_PALETTE_CATEGORY_LABELS[definition.category],
				...(COMMAND_PALETTE_KEYWORDS[action] ?? []),
			],
		};
	});
}

export function filterCommandPaletteItems({
	items,
	query,
}: {
	items: readonly CommandPaletteItem[];
	query: string;
}): CommandPaletteItem[] {
	const tokens = normalize(query).split(" ").filter(Boolean);
	if (tokens.length === 0) {
		return [...items];
	}

	return items
		.map((item, index) => ({
			index,
			item,
			score: getCommandPaletteSearchScore({ item, tokens }),
		}))
		.filter(
			(
				result,
			): result is { index: number; item: CommandPaletteItem; score: number } =>
				result.score !== null,
		)
		.sort((a, b) => {
			if (a.score !== b.score) {
				return a.score - b.score;
			}

			return a.index - b.index;
		})
		.map(({ item }) => item);
}

export function groupCommandPaletteItems({
	items,
	recentActionIds = [],
}: {
	items: readonly CommandPaletteItem[];
	recentActionIds?: readonly TActionWithOptionalArgs[];
}): CommandPaletteGroup[] {
	const groups = new Map<TActionCategory, CommandPaletteItem[]>();
	const itemByAction = new Map(items.map((item) => [item.action, item]));
	const recentItems = getUniqueRecentActionIds({
		actionIds: recentActionIds,
	}).flatMap((actionId) => {
		const item = itemByAction.get(actionId);
		return item ? [item] : [];
	});
	const recentActionSet = new Set(recentItems.map((item) => item.action));

	for (const item of items) {
		if (recentActionSet.has(item.action)) {
			continue;
		}

		const existing = groups.get(item.category);
		if (existing) {
			existing.push(item);
		} else {
			groups.set(item.category, [item]);
		}
	}

	const categoryGroups = CATEGORY_ORDER.flatMap((category) => {
		const categoryItems = groups.get(category);
		if (!categoryItems || categoryItems.length === 0) {
			return [];
		}

		return [
			{
				id: category,
				items: categoryItems,
			},
		];
	});

	if (recentItems.length === 0) {
		return categoryGroups;
	}

	return [{ id: "recent", items: recentItems }, ...categoryGroups];
}

function normalize(value: string): string {
	return value.toLowerCase().trim().replace(/\s+/g, " ");
}

function getCommandPaletteSearchScore({
	item,
	tokens,
}: {
	item: CommandPaletteItem;
	tokens: readonly string[];
}): number | null {
	const title = normalize(item.title);
	const id = normalize(item.id.replaceAll("-", " "));
	const category = normalize(item.category);
	const keywords = item.keywords.map((keyword) => normalize(keyword));
	const fields = [title, id, category, ...keywords];

	if (!tokens.every((token) => fields.some((field) => field.includes(token)))) {
		return null;
	}

	return tokens.reduce((score, token) => {
		const bestFieldScore = Math.min(
			...fields.map((field) => getFieldScore({ field, token })),
		);
		return score + bestFieldScore;
	}, 0);
}

function getFieldScore({
	field,
	token,
}: {
	field: string;
	token: string;
}): number {
	if (field === token) {
		return 0;
	}

	if (field.startsWith(token)) {
		return 10;
	}

	const wordIndex = field
		.split(" ")
		.findIndex((word) => word.startsWith(token));
	if (wordIndex !== -1) {
		return 20 + wordIndex;
	}

	const index = field.indexOf(token);
	if (index !== -1) {
		return 40 + index;
	}

	return 1000;
}

function getUniqueRecentActionIds({
	actionIds,
}: {
	actionIds: readonly TActionWithOptionalArgs[];
}): TActionWithOptionalArgs[] {
	const seen = new Set<TActionWithOptionalArgs>();
	const result: TActionWithOptionalArgs[] = [];

	for (const actionId of actionIds) {
		if (seen.has(actionId)) {
			continue;
		}

		seen.add(actionId);
		result.push(actionId);
	}

	return result;
}
