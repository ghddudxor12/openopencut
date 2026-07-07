"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function AppError({
	error,
	reset,
}: {
	error: Error & { digest?: string };
	reset: () => void;
}) {
	useEffect(() => {
		console.error("Unhandled application error:", error);
	}, [error]);

	return (
		<div className="bg-background flex h-screen w-screen items-center justify-center">
			<div className="flex max-w-md flex-col items-center gap-4 px-6 text-center">
				<div className="flex flex-col gap-2">
					<h1 className="text-foreground text-lg font-semibold">
						Something went wrong
					</h1>
					<p className="text-muted-foreground text-sm">
						An unexpected error occurred. Try again, or go back to the home
						page.
					</p>
					{error.message ? (
						<p className="text-destructive break-words text-xs">
							{error.message}
						</p>
					) : null}
				</div>
				<div className="flex items-center gap-3">
					<Button onClick={reset}>Try again</Button>
					<Button variant="outline" asChild>
						<Link href="/">Go home</Link>
					</Button>
				</div>
			</div>
		</div>
	);
}
