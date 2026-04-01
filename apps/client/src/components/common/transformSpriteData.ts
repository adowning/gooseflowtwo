import type { AnimationFrameData, SpriteData } from "@/types/interfaces/animation";

export // (Include or import transformRawSpriteJsonToSpriteData function here)
function transformRawSpriteJsonToSpriteData(rawData: any, defaultImageName?: string): SpriteData {
  const frames: Record<string, AnimationFrameData> = {};
  if (rawData && rawData.frames) {
    if (Array.isArray(rawData.frames)) {
      // Handle Array format (e.g., rewards.json)
      for (const frameEntry of rawData.frames) {
        const frameData: AnimationFrameData = {
          filename: frameEntry.filename,
          frame: { ...frameEntry.frame },
          rotated: !!frameEntry.rotated,
          trimmed: !!frameEntry.trimmed,
          spriteSourceSize: { ...frameEntry.spriteSourceSize },
          sourceSize: { ...frameEntry.sourceSize },
        };
        frames[frameEntry.filename] = frameData;
      }
    } else if (typeof rawData.frames === "object") {
      // Handle Object/Hash format (e.g., wheel.json, favorite_hearts.json)
      for (const filename in rawData.frames) {
        if (Object.hasOwn(rawData.frames, filename)) {
          const frameEntry = rawData.frames[filename];
          frames[filename] = {
            filename: filename,
            frame: { ...frameEntry.frame },
            rotated: !!frameEntry.rotated,
            trimmed: !!frameEntry.trimmed,
            spriteSourceSize: { ...frameEntry.spriteSourceSize },
            sourceSize: { ...frameEntry.sourceSize },
          };
        }
      }
    }
  }
  return {
    frames,
    meta: rawData.meta
      ? { ...rawData.meta, image: defaultImageName || rawData.meta?.image }
      : { image: defaultImageName },
  };
}
