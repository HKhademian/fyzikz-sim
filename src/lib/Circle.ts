import { bounce, friction, gravity } from "./const";
import { iBody } from "./iBody";
import { Vector } from "./Vector";

export class Circle implements iBody {
  public mass: number;

  constructor(
    public pos: Vector,
    public vel: Vector,
    public radius: number,
  ) {
    this.mass = radius;
  }

  get x() { return this.pos.x; }
  set x(val: number) { this.pos.x = val; }
  get y() { return this.pos.y; }
  set y(val: number) { this.pos.y = val; }
  get vx() { return this.vel.x; }
  set vx(val: number) { this.vel.x = val; }
  get vy() { return this.vel.y; }
  set vy(val: number) { this.vel.y = val; }

  update(canvas: HTMLCanvasElement) {
    this.vel.y += gravity;
    this.pos.add(this.vel);

    // Wall collisions
    if (this.pos.x + this.radius > canvas.width) {
      this.pos.x = canvas.width - this.radius;
      this.vel.x *= -bounce;
    }
    else if (this.pos.x - this.radius < 0) {
      this.pos.x = this.radius;
      this.vel.x *= -bounce;
    }

    if (this.pos.y + this.radius > canvas.height) {
      this.pos.y = canvas.height - this.radius;
      this.vel.y *= -bounce;
      this.vel.x *= friction;
    }
    else if (this.pos.y - this.radius < 0) {
      this.pos.y = this.radius;
      this.vel.y *= -bounce;
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.beginPath();
    ctx.arc(this.pos.x, this.pos.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#007bff';
    ctx.fill();
    ctx.closePath();
  }
}