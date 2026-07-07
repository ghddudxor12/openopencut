import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useEffect, useState } from "react";

const CONFIRM_TEXT = "DELETE";

export function DeleteProjectDialog({
	isOpen,
	onOpenChange,
	onConfirm,
	projectNames,
}: {
	isOpen: boolean;
	onOpenChange: (open: boolean) => void;
	onConfirm: () => void;
	projectNames: string[];
}) {
	const count = projectNames.length;
	const isSingle = count === 1;
	const singleName = isSingle ? projectNames[0] : null;
	const [confirmText, setConfirmText] = useState("");
	const isConfirmed = confirmText.trim().toUpperCase() === CONFIRM_TEXT;

	useEffect(() => {
		if (isOpen) {
			setConfirmText("");
		}
	}, [isOpen]);

	const handleConfirm = () => {
		if (!isConfirmed) return;
		onConfirm();
	};

	return (
		<Dialog open={isOpen} onOpenChange={onOpenChange}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>
						{singleName ? (
							<>
								{"Delete '"}
								<span className="inline-block max-w-[300px] truncate align-bottom">
									{singleName}
								</span>
								{"'?"}
							</>
						) : (
							`Delete ${count} projects?`
						)}
					</DialogTitle>
				</DialogHeader>
				<DialogBody>
					<Alert variant="destructive">
						<AlertTitle>Warning</AlertTitle>
						<AlertDescription>
							This will permanently delete{" "}
							{singleName ? (
								<>
									&quot;{singleName}&quot;
								</>
							) : (
								`${count} projects`
							)}{" "}
							and all associated files.
						</AlertDescription>
					</Alert>
					<div className="flex flex-col gap-3">
						<Label
							className="text-xs font-semibold text-muted-foreground"
							htmlFor="delete-project-confirm"
						>
							Type &quot;{CONFIRM_TEXT}&quot; to confirm
						</Label>
						<Input
							id="delete-project-confirm"
							type="text"
							placeholder={CONFIRM_TEXT}
							size="lg"
							variant="destructive"
							value={confirmText}
							onChange={(event) => setConfirmText(event.target.value)}
							onKeyDown={(event) => {
								if (event.key === "Enter") {
									event.preventDefault();
									handleConfirm();
								}
							}}
							autoComplete="off"
						/>
					</div>
				</DialogBody>
				<DialogFooter>
					<Button variant="outline" onClick={() => onOpenChange(false)}>
						Cancel
					</Button>
					<Button
						variant="destructive"
						onClick={handleConfirm}
						disabled={!isConfirmed}
					>
						{isSingle ? "Delete project" : `Delete ${count} projects`}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
