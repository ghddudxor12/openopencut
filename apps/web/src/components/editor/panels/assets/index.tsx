"use client";

import { useActionHandler } from "@/actions/use-action-handler";
import { Separator } from "@/components/ui/separator";
import {
	TAB_KEYS,
	type Tab,
	useAssetsPanelStore,
} from "@/components/editor/panels/assets/assets-panel-store";
import { TabBar } from "./tabbar";
import { Captions } from "@/subtitles/components/assets-view";
import { MediaView } from "./views/assets";
import { SettingsView } from "./views/settings";
import { SoundsView } from "@/sounds/components/assets-view";
import { StickersView } from "@/stickers/components/assets-view";
import { TextView } from "@/text/components/assets-view";
import { EffectsView } from "@/effects/components/assets-view";

const NAVIGABLE_TAB_KEYS = [
	"media",
	"sounds",
	"text",
	"stickers",
	"effects",
	"captions",
	"settings",
] as const satisfies readonly Tab[];
const NAVIGABLE_TAB_KEY_SET: ReadonlySet<Tab> = new Set(NAVIGABLE_TAB_KEYS);

function getAdjacentTab({
	activeTab,
	direction,
}: {
	activeTab: Tab;
	direction: -1 | 1;
}): Tab {
	const tabKeys: readonly Tab[] = NAVIGABLE_TAB_KEY_SET.has(activeTab)
		? NAVIGABLE_TAB_KEYS
		: TAB_KEYS;
	const currentIndex = tabKeys.indexOf(activeTab);
	const nextIndex =
		(currentIndex + direction + tabKeys.length) % tabKeys.length;
	return tabKeys[nextIndex];
}

export function AssetsPanel() {
	const { activeTab, setActiveTab } = useAssetsPanelStore();

	useActionHandler(
		"next-assets-panel",
		() => setActiveTab(getAdjacentTab({ activeTab, direction: 1 })),
		undefined,
	);
	useActionHandler(
		"previous-assets-panel",
		() => setActiveTab(getAdjacentTab({ activeTab, direction: -1 })),
		undefined,
	);
	useActionHandler("open-media-panel", () => setActiveTab("media"), undefined);
	useActionHandler("open-sounds-panel", () => setActiveTab("sounds"), undefined);
	useActionHandler("open-text-panel", () => setActiveTab("text"), undefined);
	useActionHandler(
		"open-stickers-panel",
		() => setActiveTab("stickers"),
		undefined,
	);
	useActionHandler(
		"open-effects-panel",
		() => setActiveTab("effects"),
		undefined,
	);
	useActionHandler(
		"open-captions-panel",
		() => setActiveTab("captions"),
		undefined,
	);
	useActionHandler(
		"open-settings-panel",
		() => setActiveTab("settings"),
		undefined,
	);

	const viewMap: Record<Tab, React.ReactNode> = {
		media: <MediaView />,
		sounds: <SoundsView />,
		text: <TextView />,
		stickers: <StickersView />,
		effects: <EffectsView />,
		captions: <Captions />,
		settings: <SettingsView />,
	};

	return (
		<div className="panel bg-background flex h-full rounded-sm border overflow-hidden">
			<TabBar />
			<Separator orientation="vertical" />
			<div className="flex-1 overflow-hidden">{viewMap[activeTab]}</div>
		</div>
	);
}
