export interface AnimationFrameData {
  filename: string; // Original filename, might not be directly used if x,y,w,h are absolute
  frame: { x: number; y: number; w: number; h: number }; // Position and size in the spritesheet
  rotated: boolean; // If the frame is rotated in the spritesheet
  trimmed: boolean; // If whitespace was trimmed
  spriteSourceSize: { x: number; y: number; w: number; h: number }; // Actual size and offset of the sprite content
  sourceSize: { w: number; h: number }; // Original size of the sprite before trimming
}

export interface SpriteData {
  frames: Record<string, AnimationFrameData>;
  meta?: {
    app?: string;
    version?: string;
    image?: string; // Filename of the spritesheet image
    format?: string;
    size?: { w: number; h: number }; // Total size of the spritesheet image
    scale?: string;

    // TexturePacker or other tools might add more meta data
  };
}

// export interface AnimationConfig {
//   name: string;
//   spritesheetUrl: string;
//   spriteDataUrl: string; // URL to the JSON file containing SpriteData
//   fps?: number;
//   loop?: boolean;
//   width?: number; // Optional: default display width if not from spriteData
//   height?: number; // Optional: default display height
//   autoplay?: boolean;
//   description?: string;

//   onComplete?: () => void; // Callback when a non-looping animation finishes
// }

// Type for messages coming from WebSocket to control animations
