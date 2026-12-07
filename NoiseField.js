////////////////////////// NOISE FIELD BACKGROUND //////////////////////////
// A field of particles that drift around according to Perlin noise.
// Trails are left behind, faded in and out depending on tracker lock on time.

// Adapted from "Easy Perlin noise flow fields" by Dobladov (2023): https://editor.p5js.org/dobladov/sketches/E_Zbo5GgM

class NoiseField {
  constructor() {
    this.num = 2000; // Number of particles
    this.noiseScale = 0.05; // Noise level
    this.particles = [];

    // Graphics buffer
    this.graphics = createGraphics(width, height);
    this.graphics.background(0);
    this.graphics.stroke(255);

    // Spawn particles randomly on the canvas
    for (let i = 0; i < this.num; i++) {
      this.particles.push(createVector(random(width), random(height)));
    }
  }

  // Higher = more particles, less fade 
  // Lower = fewer particles, more fade
  update(amount) {
    if (amount < 0.01) return;

    this.graphics.background(0, lerp(25, 6, amount));
    let active = floor(this.num * lerp(0.25, 1, amount));

    for (let i = 0; i < active; i++) {
      let p = this.particles[i];
      this.graphics.point(p.x, p.y);

      let n = noise(p.x * this.noiseScale, p.y * this.noiseScale);
      let a = TAU * n;
      p.x += cos(a);
      p.y += sin(a);

      // Respawn anything that has moved off the canvas
      if (p.x < 0 || p.x > width || p.y < 0 || p.y > height) {
        p.x = random(width);
        p.y = random(height);
      }
    }
  }

  // Draw graphics to canvas, tinted by lock on time
  display(amount) {
    if (amount < 0.01) return;
    push();
    tint(255, amount * 255);
    image(this.graphics, 0, 0);
    pop();
  }
}