import { DraggableItem } from "@/components/editor/panels/assets/draggable-item";
import { PanelView } from "@/components/editor/panels/assets/views/base-panel";
import { useEditor } from "@/editor/use-editor";
import type { ParamValues } from "@/params";
import { DEFAULTS } from "@/timeline/defaults";
import { buildTextElement } from "@/timeline/element-utils";
import { cn } from "@/utils/ui";
import type { MediaTime } from "@/wasm";

interface TextPreset {
	id: string;
	name: string;
	content: string;
	params: Partial<ParamValues>;
	previewClassName: string;
	labelClassName: string;
	containerClassName?: string;
}

const TEXT_PRESETS: TextPreset[] = [
	{
		id: "default",
		name: "Default text",
		content: "Default text",
		params: {},
		previewClassName: "bg-accent",
		labelClassName: "text-xs",
	},
	{
		id: "heading",
		name: "Heading",
		content: "Heading",
		params: {
			content: "Heading",
			fontSize: 28,
			fontWeight: "bold",
			letterSpacing: 0,
			"transform.positionY": -24,
		},
		previewClassName: "bg-slate-950",
		labelClassName: "text-lg font-bold text-white",
	},
	{
		id: "subtitle",
		name: "Subtitle",
		content: "Subtitle",
		params: {
			content: "Subtitle",
			fontSize: 18,
			fontWeight: "normal",
			"transform.positionY": 24,
		},
		previewClassName: "bg-zinc-900",
		labelClassName: "text-sm font-medium text-white",
	},
	{
		id: "lower-third",
		name: "Lower third",
		content: "Name / Title",
		params: {
			content: "Name / Title",
			fontSize: 16,
			textAlign: "left",
			"background.enabled": true,
			"background.color": "#111827",
			"background.cornerRadius": 12,
			"background.paddingX": 20,
			"background.paddingY": 14,
			"transform.positionX": -28,
			"transform.positionY": 34,
		},
		previewClassName: "items-end justify-start bg-neutral-950 p-3",
		labelClassName: "rounded bg-white px-2 py-1 text-[0.65rem] font-semibold text-black",
	},
	{
		id: "caption",
		name: "Caption",
		content: "Caption text",
		params: {
			content: "Caption text",
			fontSize: 14,
			"background.enabled": true,
			"background.color": "#000000",
			"background.cornerRadius": 8,
			"background.paddingX": 18,
			"background.paddingY": 10,
			"transform.positionY": 38,
		},
		previewClassName: "items-end bg-stone-800 p-3",
		labelClassName: "rounded bg-black/80 px-2 py-1 text-[0.65rem] text-white",
	},
];

export function TextView() {
	const editor = useEditor();

	const handleAddToTimeline = ({
		currentTime,
		preset,
	}: {
		currentTime: MediaTime;
		preset: TextPreset;
	}) => {
		const activeScene = editor.scenes.getActiveScene();
		if (!activeScene) return;

		const element = buildTextElement({
			raw: {
				...DEFAULTS.text.element,
				name: preset.name,
				params: {
					...DEFAULTS.text.element.params,
					...preset.params,
					content: preset.content,
				},
			},
			startTime: currentTime,
		});

		editor.timeline.insertElement({
			element,
			placement: { mode: "auto" },
		});
	};

	return (
		<PanelView title="Text">
			<div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(96px, 1fr))" }}>
				{TEXT_PRESETS.map((preset) => (
					<DraggableItem
						key={preset.id}
						name={preset.name}
						preview={<TextPresetPreview preset={preset} />}
						dragData={{
							id: preset.id,
							type: DEFAULTS.text.element.type,
							name: preset.name,
							content: preset.content,
							params: preset.params,
						}}
						aspectRatio={1}
						onAddToTimeline={({ currentTime }) =>
							handleAddToTimeline({ currentTime, preset })
						}
						addButtonLabel={getTextPresetAddLabel({ preset })}
						shouldShowLabel={false}
						containerClassName={preset.containerClassName ?? "w-full"}
					/>
				))}
			</div>
		</PanelView>
	);
}

function getTextPresetAddLabel({ preset }: { preset: TextPreset }) {
	const normalizedName = preset.name.toLowerCase();
	const presetLabel = normalizedName.includes("text")
		? preset.name
		: `${preset.name} text`;
	return `Add ${presetLabel} to timeline`;
}

function TextPresetPreview({ preset }: { preset: TextPreset }) {
	return (
		<div
			className={cn(
				"flex size-full items-center justify-center overflow-hidden rounded p-2",
				preset.previewClassName,
			)}
		>
			<span className={cn("select-none text-center", preset.labelClassName)}>
				{preset.content}
			</span>
		</div>
	);
}
