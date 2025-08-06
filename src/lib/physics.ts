import { Circle } from "./Circle";
import { bounce } from "./const";

export const isColliding = (a: Circle, b: Circle) => {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy) < a.radius + b.radius;
};

export const resolveCollision = (a: Circle, b: Circle) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  if (dist === 0) return;

  // Minimum translation distance to push balls apart after intersecting
  const overlap = a.radius + b.radius - dist;
  if (overlap > 0) {
    const nx = dx / dist;
    const ny = dy / dist;

    // Move circles so they are exactly touching, no overlap
    const separation = overlap + 0.1; // small epsilon to prevent sticking
    const totalMass = a.mass + b.mass;
    a.x -= (separation * nx * b.mass) / totalMass;
    a.y -= (separation * ny * b.mass) / totalMass;
    b.x += (separation * nx * a.mass) / totalMass;
    b.y += (separation * ny * a.mass) / totalMass;

    // Relative velocity
    const vxRel = a.vx - b.vx;
    const vyRel = a.vy - b.vy;
    const velAlongNormal = vxRel * nx + vyRel * ny;

    // Only resolve if moving toward each other
    if (velAlongNormal < 0) {
      // Calculate impulse scalar
      const restitution = bounce;
      const impulse = -(1 + restitution) * velAlongNormal / (1 / a.mass + 1 / b.mass);

      // Apply impulse to the velocities along the normal only
      const impulseX = impulse * nx;
      const impulseY = impulse * ny;

      a.vx += impulseX / a.mass;
      a.vy += impulseY / a.mass;
      b.vx -= impulseX / b.mass;
      b.vy -= impulseY / b.mass;
    }
  }
};