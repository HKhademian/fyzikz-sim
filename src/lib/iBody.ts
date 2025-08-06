import { Vector } from "./Vector";

export interface iBody {
  pos: Vector;
  vel: Vector;
  mass: number;
  update(canvas: HTMLCanvasElement): void;
  draw(ctx: CanvasRenderingContext2D): void;
}
