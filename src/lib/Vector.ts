
export class Vector {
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
