// ---------- BASE ----------
class Background {
  constructor() {
    this.graphics = createGraphics(width, height);
  }
	
  update() {
  }

  display() {
    image(this.graphics, 0, 0);
  }
}

// ---------- BACKGROUND 1: YELLOW BLOCK GRID ----------
class BlockBackground extends Background {
  constructor(colours, gridSize, minSize) {
    super();
    this.colours = colours;
    this.gridSize = gridSize;
    this.minSize = minSize;
    this.squares = [];
    this.graphics.noStroke();

    this.build();
  }

  // Grid Loop 
  build() {
    for (let x = 0; x < width; x += this.gridSize) {
      for (let y = 0; y < height; y += this.gridSize) {
        let r = random(1);
        if (r < 0.6) {
          this.graphics.fill(random(this.colours));
          this.graphics.rect(x, y, this.gridSize);
          this.squares.push({ x: x, y: y, size: this.gridSize });
        } else {
          for (let x2 = 0; x2 < this.gridSize; x2 += this.minSize) {
            for (let y2 = 0; y2 < this.gridSize; y2 += this.minSize) {
              this.graphics.fill(random(this.colours));
              this.graphics.rect(x + x2, y + y2, this.minSize);
              this.squares.push({ x: x + x2, y: y + y2, size: this.minSize });
            }
          }
        }
      }
    }
  }
}

// ---------- BACKGROUND 2: NOISE NETWORK ----------
class NoiseBackground extends Background {
  constructor() {
    super();
    this.num = 2000;
    this.noiseScale = 0.05;
    this.particles = [];

    this.graphics.background(0);
    this.graphics.stroke(255);

    for (let i = 0; i < this.num; i++) {
      this.particles.push(createVector(random(width), random(height)));
    }
  }

  update() {
    this.graphics.background(0, 10);

    for (let i = 0; i < this.num; i++) {
      let p = this.particles[i];
      this.graphics.point(p.x, p.y);
      let n = noise(p.x * this.noiseScale, p.y * this.noiseScale);
      let a = TAU * n;
      p.x += cos(a);
      p.y += sin(a);
    }
  }
}3