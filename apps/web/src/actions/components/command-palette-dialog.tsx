"use client";

import { useMemo, useState } from "react";
import { Command } from "cmdk";
import { SearchIcon } from "lucide-react";
import {
	invokeAction,
	isActionWithOptionalArgs,
	type TActionWithOptionalArgs,
} from "@/actions";
import {
	COMMAND_PALETTE_CATEGORY_LABELS,
	filterCommandPaletteItems,
	getCommandPaletteItems,
	groupCommandPaletteItems,
	type CommandPaletteItem,
} from "@/actions/command-palette";
import { useActionHandler } from "@/actions/use-action-handler";
import { useKeyboardShortcutsHelp } from "@/actions/use-keyboard-shortcuts-help";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/utils/ui";

const RECENT_COMMANDS_STORAGE_KEY = "opencut:command-palette:recent-actions";
const RECENT_COMMANDS_LIMIT = 5;

export function CommandPaletteDialog({
	isOpen,
	onOpenChange,
}: {
	isOpen: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const [query, setQuery] = useState("");
	const [recentActions, setRecentActions] = useState(() =>
		readRecentActionsFromStorage(),
	);
	const { shortcuts } = useKeyboardShortcutsHelp();

	useActionHandler(
		"open-command-palette",
		() => {
			onOpenChange(true);
		},
		undefined,
	);

	const shortcutsByAction = useMemo(() => {
		return new Map(shortcuts.map((shortcut) => [shortcut.action, shortcut.keys]));
	}, [shortcuts]);

	const items = useMemo(() => getCommandPaletteItems(), []);
	const groups = useMemo(() => {
		return groupCommandPaletteItems({
			items: filterCommandPaletteItems({ items, query }),
			recentActionIds: recentActions,
		});
	}, [items, query, recentActions]);

	const handleRunCommand = (item: CommandPaletteItem) => {
		setRecentActions((currentActions) => {
			const nextActions = [
				item.action,
				...currentActions.filter((action) => action !== item.action),
			].slice(0, RECENT_COMMANDS_LIMIT);
			writeRecentActionsToStorage({ actions: nextActions });
			return nextActions;
		});
		setQuery("");
		onOpenChange(false);
		requestAnimationFrame(() => {
			invokeAction(item.action, undefined, "mouseclick");
		});
	};

	return (
		<Dialog
			open={isOpen}
			onOpenChange={(open) => {
				onOpenChange(open);
				if (!open) {
					setQuery("");
				}
			}}
		>
			<DialogContent className="top-[18vh] max-h-[70vh] max-w-2xl translate-y-0 overflow-hidden p-0">
				<DialogHeader className="p-4">
					<DialogTitle>Command palette</DialogTitle>
				</DialogHeader>
				<Command shouldFilter={false} className="flex min-h-0 flex-col">
					<div className="border-b px-4 py-3">
						<div className="bg-input border-border flex h-10 items-center gap-2 rounded-md border px-3">
							<SearchIcon className="text-muted-foreground size-4" />
							<Command.Input
								value={query}
								onValueChange={setQuery}
								placeholder="Search editing commands..."
								className="placeholder:text-muted-foreground h-full flex-1 bg-transparent text-sm outline-none"
							/>
						</div>
					</div>
					<Command.List className="scrollbar-thin max-h-[46vh] overflow-y-auto p-2">
						{groups.length === 0 && (
							<Command.Empty className="text-muted-foreground px-3 py-10 text-center text-sm">
								No commands found
							</Command.Empty>
						)}
						{groups.map((group) => (
							<Command.Group
								key={group.id}
								heading={COMMAND_PALETTE_CATEGORY_LABELS[group.id]}
								className="px-1 py-1 text-xs font-medium"
							>
								{group.items.map((item) => (
									<Command.Item
										key={item.id}
										value={`${item.title} ${item.id}`}
										onSelect={() => handleRunCommand(item)}
										className={cn(
											"data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-sm px-3 py-2 text-sm outline-none",
										)}
									>
										<span className="min-w-0 truncate">{item.title}</span>
										<ShortcutHint keys={shortcutsByAction.get(item.action)} />
									</Command.Item>
								))}
							</Command.Group>
						))}
					</Command.List>
				</Command>
			</DialogContent>
		</Dialog>
	);
}

function readRecentActionsFromStorage(): TActionWithOptionalArgs[] {
	if (typeof window === "undefined") {
		return [];
	}

	try {
		const raw = window.localStorage.getItem(RECENT_COMMANDS_STORAGE_KEY);
		if (!raw) {
			return [];
		}

		const parsed: unknown = JSON.parse(raw);
		if (!Array.isArray(parsed)) {
			return [];
		}

		return parsed.filter(
			(action): action is TActionWithOptionalArgs =>
				typeof action === "string" && isActionWithOptionalArgs(action),
		);
	} catch {
		return [];
	}
}

function writeRecentActionsToStorage({
	actions,
}: {
	actions: readonly TActionWithOptionalArgs[];
}): void {
	if (typeof window === "undefined") {
		return;
	}

	try {
		window.localStorage.setItem(
			RECENT_COMMANDS_STORAGE_KEY,
			JSON.stringify(actions),
		);
	} catch {
		// Ignore storage failures; command execution should never depend on this.
	}
}

function ShortcutHint({ keys }: { keys: string[] | undefined }) {
	if (!keys || keys.length === 0) {
		return null;
	}

	const displayKey = keys[0];
	return (
		<span className="text-muted-foreground flex shrink-0 items-center gap-1 text-xs">
			{displayKey.split("+").map((keyPart) => (
				<kbd
					key={`${displayKey}-${keyPart}`}
					className="bg-background border-border rounded-sm border px-1.5 py-0.5 font-mono text-[0.68rem]"
				>
					{keyPart}
				</kbd>
			))}
		</span>
	);
}
