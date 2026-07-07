"use client";

import { Button } from "./ui/button";
import { useTheme } from "next-themes";
import { cn } from "@/utils/ui";
import { Moon02Icon, Sun03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

interface ThemeToggleProps {
	className?: string;
	iconClassName?: string;
	onToggle?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

export function ThemeToggle({
	className,
	iconClassName,
	onToggle,
}: ThemeToggleProps) {
	const { resolvedTheme, setTheme } = useTheme();

	return (
		<Button
			size="icon"
			variant="ghost"
			className={cn("size-8", className)}
			title="Toggle theme"
			onClick={(e) => {
				setTheme(resolvedTheme === "dark" ? "light" : "dark");
				onToggle?.(e);
			}}
		>
			{/* Both icons render so the swap is pure CSS and safe to hydrate. */}
			<HugeiconsIcon
				icon={Sun03Icon}
				className={cn("!size-[1.1rem] dark:hidden", iconClassName)}
			/>
			<HugeiconsIcon
				icon={Moon02Icon}
				className={cn("!size-[1.1rem] hidden dark:block", iconClassName)}
			/>
			<span className="sr-only">Toggle theme</span>
		</Button>
	);
}
