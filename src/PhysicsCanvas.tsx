import { useRef, useEffect } from 'react';
import { Vector } from './lib/Vector';
import { Circle } from './lib/Circle';
import { isColliding, resolveCollision } from './lib/physics';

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