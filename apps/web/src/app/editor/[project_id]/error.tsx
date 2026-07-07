"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function EditorError({
	error,
	reset,
}: {
	error: Error & { digest?: string };
	reset: () => void;
}) {
	useEffect(() => {
		console.error("Editor crashed:", error);
	}, [error]);

	return (
		<div className="bg-background flex h-screen w-screen items-center justify-center">
			<div className="flex max-w-md flex-col items-center gap-4 px-6 text-center">
				<div className="flex flex-col gap-2">
					<h1 className="text-foreground text-lg font-semibold">
						Something went wrong in the editor
					</h1>
					<p className="text-muted-foreground text-sm">
						Your project is saved automatically, so your latest changes should
						be safe. Try reloading the editor.
					</p>
					{error.message ? (
						<p className="text-destructive break-words text-xs">
							{error.message}
						</p>
					) : null}
				</div>
				<div className="flex items-center gap-3">
					<Button onClick={reset}>Reload editor</Button>
					<Button variant="outline" asChild>
						<Link href="/projects">Back to projects</Link>
					</Button>
				</div>
			</div>
		</div>
	);
}
