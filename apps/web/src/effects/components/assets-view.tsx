"use client";

import { useEffect, useMemo, useRef, useCallback } from "react";
import { PanelView } from "@/components/editor/panels/assets/views/base-panel";
import { useAssetsPanelStore } from "@/components/editor/panels/assets/assets-panel-store";
import { DraggableItem } from "@/components/editor/panels/assets/draggable-item";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { effectsRegistry, EFFECT_TARGET_ELEMENT_TYPES } from "@/effects";
import { effectPreviewService } from "@/services/renderer/effect-preview";
import { useEditor } from "@/editor/use-editor";
import { buildEffectElement } from "@/timeline/element-utils";
import type { EffectDefinition } from "@/effects/types";

export function EffectsView() {
	const effects = effectsRegistry.getAll();
	// Store-backed so the query survives tab switches (this view unmounts).
	const searchQuery = useAssetsPanelStore((s) => s.effectsSearchQuery);
	const setSearchQuery = useAssetsPanelStore((s) => s.setEffectsSearchQuery);
	const normalizedQuery = searchQuery.trim().toLowerCase();
	const filteredEffects = useMemo(() => {
		if (!normalizedQuery) {
			return effects;
		}

		return effects.filter((effect) => {
			const searchableText = [
				effect.name,
				effect.type,
				...effect.keywords,
			]
				.join(" ")
				.toLowerCase();
			return searchableText.includes(normalizedQuery);
		});
	}, [effects, normalizedQuery]);

	return (
		<PanelView title="Effects">
			<div className="flex flex-col gap-3">
				<EffectsSearchField value={searchQuery} onChange={setSearchQuery} />
				{filteredEffects.length > 0 ? (
					<EffectsGrid effects={filteredEffects} />
				) : (
					<EffectsEmptyState
						query={searchQuery}
						onClear={() => setSearchQuery("")}
					/>
				)}
			</div>
		</PanelView>
	);
}

function EffectsSearchField({
	value,
	onChange,
}: {
	value: string;
	onChange: (value: string) => void;
}) {
	return (
		<Input
			size="sm"
			variant="default"
			aria-label="Search effects"
			placeholder="Search effects..."
			value={value}
			onChange={({ currentTarget }) => onChange(currentTarget.value)}
			showClearIcon
			onClear={() => onChange("")}
			className="w-full"
			containerClassName="w-full"
		/>
	);
}

function EffectsEmptyState({
	query,
	onClear,
}: {
	query: string;
	onClear: () => void;
}) {
	return (
		<div className="flex min-h-40 flex-col items-center justify-center gap-3 px-4 py-8 text-center">
			<div className="flex flex-col gap-1">
				<p className="text-sm font-medium">No effects found</p>
				<p className="text-muted-foreground text-xs text-balance">
					No effects match {query.trim()}.
				</p>
			</div>
			<Button size="sm" variant="outline" onClick={onClear}>
				Clear search
			</Button>
		</div>
	);
}

function EffectsGrid({ effects }: { effects: EffectDefinition[] }) {
	return (
		<div
			className="grid gap-2"
			style={{ gridTemplateColumns: "repeat(auto-fill, minmax(96px, 1fr))" }}
		>
			{effects.map((effect) => (
				<EffectItem key={effect.type} effect={effect} />
			))}
		</div>
	);
}

function EffectPreviewCanvas({ effectType }: { effectType: string }) {
	const canvasRef = useRef<HTMLCanvasElement>(null);

	useEffect(() => {
		const render = () => {
			if (canvasRef.current) {
				effectPreviewService.renderPreview({
					effectType,
					params: {},
					targetCanvas: canvasRef.current,
				});
			}
		};

		render();
		return effectPreviewService.onPreviewImageReady({ callback: render });
	}, [effectType]);

	return <canvas ref={canvasRef} className="size-full" />;
}

function EffectItem({ effect }: { effect: EffectDefinition }) {
	const editor = useEditor();

	const handleAddToTimeline = useCallback(() => {
		const currentTime = editor.playback.getCurrentTime();
		const element = buildEffectElement({
			effectType: effect.type,
			startTime: currentTime,
		});

		editor.timeline.insertElement({
			placement: { mode: "auto", trackType: "effect" },
			element,
		});
	}, [editor, effect.type]);

	const preview = <EffectPreviewCanvas effectType={effect.type} />;

	return (
		<DraggableItem
			name={effect.name}
			preview={preview}
			dragData={{
				id: effect.type,
				name: effect.name,
				type: "effect",
				effectType: effect.type,
				targetElementTypes: EFFECT_TARGET_ELEMENT_TYPES,
			}}
			onAddToTimeline={handleAddToTimeline}
			aspectRatio={1}
			isRounded
			variant="card"
			containerClassName="w-full"
		/>
	);
}
