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

class Circle implements iBody {
  public mass: number;

  constructor(
    public x: number,
    public y: number,
    public vx: number,
    public vy: number,
    public radius: number,
  ) {
    this.mass = radius;
  }

  update(canvas: HTMLCanvasElement) {
    this.vy += gravity;
    this.x += this.vx;
    this.y += this.vy;

    // Wall collisions
    if (this.x + this.radius > canvas.width) {
      this.x = canvas.width - this.radius;
      this.vx *= -bounce;
    }
    else if (this.x - this.radius < 0) {
      this.x = this.radius;
      this.vx *= -bounce;
    }

    if (this.y + this.radius > canvas.height) {
      this.y = canvas.height - this.radius;
      this.vy *= -bounce;
      this.vx *= friction;
    }
    else if (this.y - this.radius < 0) {
      this.y = this.radius;
      this.vy *= -bounce;
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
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
  const offset = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const count = 1;
    for (let i = 0; i < count; ++i) {
      const radius = 20 + Math.random() * 10;
      const x = Math.random() * (canvas.width - radius * 2) + radius;
      const y = Math.random() * (canvas.height - radius * 2) + radius;
      const vx = (Math.random() - 0.5) * 5;
      const vy = (Math.random() - 0.5) * 5;
      circles.current.push(new Circle(x, y, vx, vy, radius));
    }

    const handleClick = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const radius = 20 + Math.random() * 10;
      const vx = (Math.random() - 0.5) * 5;
      const vy = (Math.random() - 0.5) * 5;
      circles.current.push(new Circle(x, y, vx, vy, radius));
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
          offset.current = { x: dx, y: dy };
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