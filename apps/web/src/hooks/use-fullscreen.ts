import { useCallback, useEffect, useState } from "react";

export function useFullscreen({
	containerRef,
}: {
	containerRef: React.RefObject<HTMLElement | null>;
}) {
	const [isFullscreen, setIsFullscreen] = useState(false);

	useEffect(() => {
		const handleChange = () => {
			setIsFullscreen(document.fullscreenElement !== null);
		};
		document.addEventListener("fullscreenchange", handleChange);
		return () => {
			document.removeEventListener("fullscreenchange", handleChange);
		};
	}, []);

	const toggleFullscreen = useCallback(() => {
		if (!containerRef.current) return;
		// Both calls can reject (permission denial, unsupported element);
		// an unhandled rejection here would be pure console noise.
		if (document.fullscreenElement) {
			document.exitFullscreen().catch((error) => {
				console.error("Failed to exit fullscreen:", error);
			});
		} else {
			containerRef.current.requestFullscreen().catch((error) => {
				console.error("Failed to enter fullscreen:", error);
			});
		}
	}, [containerRef]);

	return { isFullscreen, toggleFullscreen };
}
