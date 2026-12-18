import { useLayoutEffect, useRef } from "react";

interface CanvasTextProps {
  value: string;
  className?: string;
}

/** Draws visible text without placing the string in the DOM text content. */
export default function CanvasText({ value, className = "" }: CanvasTextProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const draw = () => {
      const style = window.getComputedStyle(canvas);
      const fontSize = Number.parseFloat(style.fontSize) || 16;
      const lineHeight =
        style.lineHeight === "normal"
          ? Math.ceil(fontSize * 1.25)
          : Number.parseFloat(style.lineHeight) || Math.ceil(fontSize * 1.25);
      const font = `${style.fontStyle} ${style.fontVariant} ${style.fontWeight} ${fontSize}px ${style.fontFamily}`;
      const pixelRatio = Math.max(1, window.devicePixelRatio || 1);

      context.font = font;
      const width = Math.max(1, Math.ceil(context.measureText(value).width));
      const height = Math.max(1, Math.ceil(lineHeight));

      canvas.width = Math.ceil(width * pixelRatio);
      canvas.height = Math.ceil(height * pixelRatio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      context.font = font;
      context.fillStyle = style.color;
      context.textAlign = "left";
      context.textBaseline = "middle";
      context.fillText(value, 0, height / 2);
    };

    draw();
    void document.fonts?.ready.then(draw);
    document.fonts?.addEventListener("loadingdone", draw);
    return () => document.fonts?.removeEventListener("loadingdone", draw);
  }, [value]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label="Amount shown on screen"
      className={`inline-block align-middle ${className}`}
    />
  );
}
