import { ShapeType } from "@/lib/dotEngine";

export interface Scene {
  name: string;
  duration: number;
  shapes: ShapeType[];
}