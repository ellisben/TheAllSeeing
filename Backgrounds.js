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
}

// ---------- BACKGROUND 3: RIPPLES AROUND THE EYES ----------
class RippleBackground extends Background {
  constructor(eyes) {
    super();
    this.eyes = eyes;      
    this.res = 1;
    this.spacing = 40;  
    this.blend = 30;  
    this.speed = 0.03;
    this.sharpness = 0.5;   // Lower = thinner black lines

    this.steps = 1024;      // Size of the lookup table (buildLookup)
    this.field = null; 
    this.fade = null; 
    this.lookup = [];

    // Canvas the effect is drawn on, one pixel per array entry
    this.small = createGraphics(ceil(width / this.res), ceil(height / this.res));
    this.small.pixelDensity(1);

    this.buildLookup();
  }

  // One black and white wave worked out once, so we don't need sin() and pow() for every pixel
  buildLookup() {
    for (let i = 0; i < this.steps; i++) {
      let wave = sin((i / this.steps) * TAU);
      this.lookup[i] = pow((wave + 1) / 2, this.sharpness);
    }
  }

  // The eyes never move, so the distance to them is only worked out once
  buildField() {
    let w = this.small.width;
    let h = this.small.height;
    this.field = new Float32Array(w * h);
    this.fade = new Float32Array(w * h);

    for (let x = 0; x < w; x++) {
      for (let y = 0; y < h; y++) {

        // Position on the full size canvas
        let px = x * this.res;
        let py = y * this.res;

        // Distance to the eyes, blended together so the rings join up
        let total = 0;
        for (let i = 0; i < this.eyes.length; i++) {
          let e = this.eyes[i];
          let dx = px - e.x;
          let dy = (py - e.y) * 2; // *2 makes the rings wide like the eye shape
          let d = sqrt(dx * dx + dy * dy) - e.eyeSize * 0.4; // 0 = edge of the eye
          total += exp(-d / this.blend);
        }
        let f = -this.blend * log(total);

        let index = x + y * w;
        this.field[index] = f / this.spacing;   // distance measured in waves
        this.fade[index] = constrain(f / 20, 0, 1); // 0 = white next to the eye
      }
    }
  }

  update() {
    if (this.field === null) {
      this.buildField();
    }

    this.small.loadPixels();
    let pixels = this.small.pixels;

    // How far the waves have moved so far
    let time = (frameCount * this.speed) / TAU;

    for (let i = 0; i < this.field.length; i++) {

      // Where this pixel is along the wave (0 to 1)
      let position = this.field[i] - time;
      let along = position - floor(position);

      // Black and white band, fading to white next to the eye
      let grey = this.lookup[floor(along * this.steps)];
      grey = 1 + (grey - 1) * this.fade[i];

      let index = i * 4;
      pixels[index] = grey * 255;
      pixels[index + 1] = grey * 255;
      pixels[index + 2] = grey * 255;
      pixels[index + 3] = 255;
    }

    this.small.updatePixels();
    this.graphics.image(this.small, 0, 0, width, height);
  }
}

// ---------- BACKGROUND 4: DIGITAL LAVA FLOW ----------
class LavaBackground extends Background {
  constructor(eyes) {
    super();
    this.eyes = eyes;  
    this.cellSize = 10;
    this.gap = 5;
    this.maxPower = 10;

    this.colours = [color("blue"), color("purple"), color("green")];

    // Comparing each eye proximity to the surrounding squares. 
    this.offsets = [[1, 0], [-1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]];

    this.cols = ceil(width / this.cellSize);
    this.rows = ceil(height / this.cellSize);
    this.cells = null;      // built on first update, once the eyes exist
    this.t = 0;

    this.graphics.noStroke();
  }

  // Set up every square, and block off the ones around the eyes
  build() {
    this.cells = [];
    for (let x = 0; x < this.cols; x++) {
      this.cells[x] = [];
      for (let y = 0; y < this.rows; y++) {

        // Centre of this square on the canvas
        let px = x * this.cellSize + this.cellSize / 2;
        let py = y * this.cellSize + this.cellSize / 2;

        // Is it inside the shape of an eye (plus the gap)?
        let wall = false;
        for (let i = 0; i < this.eyes.length; i++) {
          let e = this.eyes[i];
          let ex = (px - e.x) / (e.eyeSize * 0.5 + this.gap);
          let ey = (py - e.y) / (e.eyeSize * 0.25 + this.gap);
          if (ex * ex + ey * ey < 1) {
            wall = true;
          }
        }

        this.cells[x][y] = {
          colour: floor((x + y) / 2) % 3,
          power: this.maxPower,
          wall: wall
        };
      }
    }

    this.matchWalls();
  }

  // Blocked squares show the colour of the closest free square, so the eyes blend into the flow
  matchWalls() {

    // List every free square
    let free = [];
    for (let x = 0; x < this.cols; x++) {
      for (let y = 0; y < this.rows; y++) {
        if (!this.cells[x][y].wall) {
          free.push({ x: x, y: y, cell: this.cells[x][y] });
        }
      }
    }

    // For each blocked square, find the closest free one
    for (let x = 0; x < this.cols; x++) {
      for (let y = 0; y < this.rows; y++) {
        let cell = this.cells[x][y];
        if (!cell.wall) continue;

        let closestDist = Infinity;
        for (let i = 0; i < free.length; i++) {
          let d = sq(free[i].x - x) + sq(free[i].y - y);
          if (d < closestDist) {
            closestDist = d;
            cell.source = free[i].cell;
          }
        }
      }
    }
  }

  // One pass over every square (squares are updated in place)
  step(dir) {
    for (let x = this.cols - 1; x >= 0; x--) {
      for (let y = this.rows - 1; y >= 0; y--) {
        let cell = this.cells[x][y];
        if (cell.wall) continue; // the eyes never change

        // Pick one neighbour (wrapping round the edges)
        let offset = this.offsets[(this.t & dir) % 8];
        let nx = (x + offset[0] + this.cols) % this.cols;
        let ny = (y + offset[1] + this.rows) % this.rows;
        let neighbour = this.cells[nx][ny];
        if (neighbour.wall) continue; // the eyes never eat anything

        // If the neighbour's colour beats this one, wear it down
        if ((neighbour.colour - cell.colour + 3) % 3 == 1) {
          cell.power--;
          if (cell.power == 0) {
            cell.colour = neighbour.colour;
            cell.power = this.maxPower;
          }
        }
      }
    }
  }

  update() {
    if (this.cells === null) {
      this.build();
    }

    this.t++;
    for (let dir = 0; dir < 8; dir++) {
      this.step(dir);
    }

    // Draw every square
    for (let x = 0; x < this.cols; x++) {
      for (let y = 0; y < this.rows; y++) {
        let cell = this.cells[x][y];
        if (cell.wall) {
          cell = cell.source; // blocked square: copy the closest free square
        }
        this.graphics.fill(this.colours[cell.colour]);
        this.graphics.rect(x * this.cellSize, y * this.cellSize, this.cellSize, this.cellSize);
      }
    }
  }
}