import { ShapeType } from "@/lib/dotEngine";

export interface Scene {
  name: string;
  duration: number;
  shapes: ShapeType[];
}
export interface ScenePlayerState {
  currentIndex: number;
  totalShapes: number;
  currentShape: ShapeType | undefined;
  progress: number;
  isFirst: boolean;
  isLast: boolean;
  isPlaying: boolean;
}