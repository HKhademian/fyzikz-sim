import { useRef, useEffect } from 'react';

const gravity = 0.5;
const bounce = 0.7;
const friction = 0.99;

interface iBody {
  x: number;
  y: number;
  radius: number;
  vx: number;
  vy: number;
  mass: number;
  update(canvas: HTMLCanvasElement): void;
  draw(ctx: CanvasRenderingContext2D): void;
}

class Vector {
  constructor(public x: number, public y: number) { }

  add(v: Vector) {
    this.x += v.x;
    this.y += v.y;
    return this;
  }

  subtract(v: Vector) {
    this.x -= v.x;
    this.y -= v.y;
    return this;
  }

  scale(s: number) {
    this.x *= s;
    this.y *= s;
    return this;
  }

  clone() {
    return new Vector(this.x, this.y);
  }

  length() {
    return Math.hypot(this.x, this.y);
  }

  normalize() {
    const len = this.length();
    if (len > 0) {
      this.x /= len;
      this.y /= len;
    }
    return this;
  }

  dot(v: Vector) {
    return this.x * v.x + this.y * v.y;
  }
}

class Circle implements iBody {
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

const isColliding = (a: Circle, b: Circle) => {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy) < a.radius + b.radius;
};

const resolveCollision = (a: Circle, b: Circle) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  if (dist === 0) return;

  // Minimum translation distance to push balls apart after intersecting
  const overlap = a.radius + b.radius - dist;
  if (overlap > 0) {
    const nx = dx / dist;
    const ny = dy / dist;

    // Move circles apart proportionally to their mass
    const totalMass = a.mass + b.mass;
    a.x -= (overlap * nx * b.mass) / totalMass;
    a.y -= (overlap * ny * b.mass) / totalMass;
    b.x += (overlap * nx * a.mass) / totalMass;
    b.y += (overlap * ny * a.mass) / totalMass;

    // Relative velocity
    const vxRel = a.vx - b.vx;
    const vyRel = a.vy - b.vy;
    const velAlongNormal = vxRel * nx + vyRel * ny;

    if (velAlongNormal < 0) {
      // Calculate impulse scalar
      const restitution = bounce;
      const impulse = -(1 + restitution) * velAlongNormal / (1 / a.mass + 1 / b.mass);

      // Apply impulse to the velocities
      const impulseX = impulse * nx;
      const impulseY = impulse * ny;

      a.vx += impulseX / a.mass;
      a.vy += impulseY / a.mass;
      b.vx -= impulseX / b.mass;
      b.vy -= impulseY / b.mass;
    }
  }
};

export default function PhysicsCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const circles = useRef<Circle[]>([]);
  const draggedCircle = useRef<Circle | null>(null);
  const offset = useRef(new Vector(0, 0));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const count = 5;
    circles.current.length = 0;
    for (let i = 0; i < count; ++i) {
      const radius = 20 + Math.random() * 10;
      const x = Math.random() * (canvas.width - radius * 2) + radius;
      const y = Math.random() * (canvas.height - radius * 2) + radius;
      const vx = (Math.random() - 0.5) * 5;
      const vy = (Math.random() - 0.5) * 5;
      circles.current.push(new Circle(new Vector(x, y), new Vector(vx, vy), radius));
    }

    const handleClick = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const radius = 20 + Math.random() * 10;
      const vx = (Math.random() - 0.5) * 5;
      const vy = (Math.random() - 0.5) * 5;
      circles.current.push(new Circle(new Vector(x, y), new Vector(vx, vy), radius));
    };

    const handleMouseDown = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      for (const circle of circles.current) {
        const dx = x - circle.x;
        const dy = y - circle.y;
        if (Math.hypot(dx, dy) <= circle.radius) {
          draggedCircle.current = circle;
          offset.current = new Vector(dx, dy);
          circle.vx = 0;
          circle.vy = 0;
          break;
        }
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!draggedCircle.current) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      draggedCircle.current.x = x - offset.current.x;
      draggedCircle.current.y = y - offset.current.y;
    };

    const handleMouseUp = () => {
      draggedCircle.current = null;
    };

    canvas.addEventListener('click', handleClick);
    canvas.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    let animationId: number;
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < circles.current.length; i++) {
        const c = circles.current[i];
        if (c !== draggedCircle.current) {
          c.update(canvas);
        }

        for (let j = i + 1; j < circles.current.length; j++) {
          if (isColliding(c, circles.current[j])) {
            resolveCollision(c, circles.current[j]);
          }
        }

        c.draw(ctx);
      }

      animationId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationId);
      canvas.removeEventListener('click', handleClick);
      canvas.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={800}
      height={600}
      style={{ border: '1px solid #ccc', background: '#fff' }}
    />
  );
}