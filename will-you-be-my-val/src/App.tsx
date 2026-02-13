import { Heart } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

function App() {
  // Note: This project disallows `enum` (see TypeScript erasable syntax setting),
  // so we use an "as const" object + union type instead.
  const Response = {
    YES: "YES",
    MAYBE_LATER: "MAYBE_LATER",
    NO_RESPONSE: "NO_RESPONSE",
  } as const;
  type Response = (typeof Response)[keyof typeof Response];

  const [hasResponded, setHasResponded] = useState<Response>(
    Response.NO_RESPONSE,
  );

  // "Maybe later" dodge behavior.
  // - We keep the button inside a bounded "play area" so it doesn't fly off-screen.
  // - On hover (and on touch), we move it to a random safe spot that avoids the YES button.
  const playAreaRef = useRef<HTMLDivElement | null>(null);
  const yesButtonRef = useRef<HTMLButtonElement | null>(null);
  const maybeLaterButtonRef = useRef<HTMLButtonElement | null>(null);
  const [maybeLaterPos, setMaybeLaterPos] = useState<{ x: number; y: number } | null>(
    null,
  );
  const maybeLaterPosRef = useRef<{ x: number; y: number } | null>(null);

  const setMaybeLaterPosSafe = useCallback((next: { x: number; y: number }) => {
    maybeLaterPosRef.current = next;
    setMaybeLaterPos(next);
  }, []);

  const moveMaybeLater = useCallback(() => {
    const playArea = playAreaRef.current;
    const maybeBtn = maybeLaterButtonRef.current;
    if (!playArea || !maybeBtn) return;

    const areaRect = playArea.getBoundingClientRect();
    const maybeRect = maybeBtn.getBoundingClientRect();
    const yesRect = yesButtonRef.current?.getBoundingClientRect();

    // Padding so the button doesn't sit on the edge.
    const padding = 12;

    const minX = padding + maybeRect.width / 2;
    const maxX = Math.max(minX, areaRect.width - padding - maybeRect.width / 2);
    const minY = padding + maybeRect.height / 2;
    const maxY = Math.max(minY, areaRect.height - padding - maybeRect.height / 2);

    const rand = (min: number, max: number) => min + Math.random() * (max - min);

    // Convert YES rect into play-area-relative coords (if it exists).
    const yesLocal =
      yesRect
        ? {
            left: yesRect.left - areaRect.left,
            top: yesRect.top - areaRect.top,
            right: yesRect.right - areaRect.left,
            bottom: yesRect.bottom - areaRect.top,
          }
        : null;

    const overlapsYes = (x: number, y: number) => {
      if (!yesLocal) return false;
      const left = x - maybeRect.width / 2;
      const right = x + maybeRect.width / 2;
      const top = y - maybeRect.height / 2;
      const bottom = y + maybeRect.height / 2;
      return (
        left < yesLocal.right &&
        right > yesLocal.left &&
        top < yesLocal.bottom &&
        bottom > yesLocal.top
      );
    };

    const isTooCloseToPrevious = (x: number, y: number) => {
      const prev = maybeLaterPosRef.current;
      if (!prev) return false;
      const dx = x - prev.x;
      const dy = y - prev.y;
      // Small minimum distance so it *visibly* moves.
      return Math.hypot(dx, dy) < 48;
    };

    // Try a few times to find a good spot.
    for (let i = 0; i < 20; i++) {
      const x = rand(minX, maxX);
      const y = rand(minY, maxY);
      if (overlapsYes(x, y)) continue;
      if (isTooCloseToPrevious(x, y)) continue;
      setMaybeLaterPosSafe({ x, y });
      return;
    }

    // Fallback: still move somewhere even if we couldn't avoid overlap.
    setMaybeLaterPosSafe({ x: rand(minX, maxX), y: rand(minY, maxY) });
  }, [setMaybeLaterPosSafe]);

  useEffect(() => {
    // Initial placement (after first paint) so we know button dimensions.
    // Note: requestAnimationFrame ensures refs are set and layout is ready.
    requestAnimationFrame(() => moveMaybeLater());

    // Keep the button within bounds on resize.
    const handleResize = () => moveMaybeLater();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [moveMaybeLater]);

  return (
    <>
      {/* Tailwind note: `bg-red` isn't a valid Tailwind class — use a shade like `bg-red-500`. */}
      <div className="w-screen h-screen flex flex-col items-center p-16">
        <h1> Will You Be My Valentine?</h1>
        {hasResponded === Response.YES ? (
          <div className="p-8">
            <YesCard />
          </div>
        ) : hasResponded === Response.MAYBE_LATER ? (
          <div className="p-8">
            <div></div>
          </div>
        ) : hasResponded === Response.NO_RESPONSE ? (
          // Play area: relative container so the "Maybe later" button can dodge within it.
          <div ref={playAreaRef} className="relative w-[min(720px,95vw)] h-40 p-8">
            <div className="absolute left-1/2 top-1/2 -translate-x-[140px] -translate-y-1/2">
              <CustomButton
                buttonRef={yesButtonRef}
                onClick={() => setHasResponded(Response.YES)}
              >
                YES!
              </CustomButton>
            </div>

            <div
              className="absolute"
              style={{
                // If we don't have a computed position yet, keep it near the YES button.
                left: maybeLaterPos?.x ?? "65%",
                top: maybeLaterPos?.y ?? "50%",
                transform: "translate(-50%, -50%)",
              }}
            >
              <CustomButton
                buttonRef={maybeLaterButtonRef}
                onClick={() => setHasResponded(Response.MAYBE_LATER)}
                // Hover = dodge (desktop). Touch start = dodge (mobile/tablet).
                onMouseEnter={moveMaybeLater}
                onTouchStart={moveMaybeLater}
              >
                MAYBE LATER?
              </CustomButton>
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}

function YesCard() {
  return (
    <div className="flex flex-col items-center justify-center gap-4">
      <Heart className="w-16 h-16 text-[#FF4D8D] fill-[#FF4D8D] animate-pulse" />
      <h2>I love you baby!</h2>
    </div>
  );
}

function CustomButton({
  children,
  buttonRef,
  className,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  children: React.ReactNode;
  buttonRef?: React.Ref<HTMLButtonElement>;
}) {
  return (
    <button
      ref={buttonRef}
      // Allow caller overrides; keep the default styling.
      className={`bg-blue-500 text-white px-4 py-2 rounded-md ${className ?? ""}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export default App;
