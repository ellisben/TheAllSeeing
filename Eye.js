//////////////////////// EYE CLASS ////////////////////////
// Eye design and behaviour. ASCII rendering, wandering and gaze tracking.
// Other attributes such as size, pupil size and intensity are set in the constructor.

// Attributes
class Eye {
  constructor(x, y, eyeSize, pupilSize) {
    this.x = x;
    this.y = y;
    this.eyeSize = eyeSize;
    this.pupilSize = pupilSize;
    this.look = createVector(x, y); // where the eye is currently looking
    this.intensity = 0;             // 0 = wandering,  1 = locked on
    this.seed = random(1000);       // gives each eye its own wandering path
  }

  //  Check edges to keep eye spawning off screen.
  checkEdges() {
    let r = this.eyeSize / 2;
    this.x = constrain(this.x, r, width - r);
    this.y = constrain(this.y, r, height - r);
    this.look.set(this.x, this.y);
  }

  // Look at a point. locked = true
  // The eye will snap to the point, pupil shrinks and turns red
  lookAt(tx, ty, locked) {
    this.intensity = lerp(this.intensity, locked ? 1 : 0, 0.08);

    let speed = lerp(0.15, 0.4, this.intensity);
    this.look.x = lerp(this.look.x, tx, speed);
    this.look.y = lerp(this.look.y, ty, speed);
  }

  // Perlin noise wandering.
  wander() {
    let t = frameCount * 0.007; // lower = slower
    let rx = this.eyeSize * 0.26;
    let ry = this.eyeSize * 0.1;

    // extend noise wandering beyond eye, so the pupil can move more naturally
    let nx = constrain((noise(this.seed, t) - 0.5) * 3, -1, 1);
    let ny = constrain((noise(this.seed + 100, t) - 0.5) * 3, -1, 1);

    this.lookAt(this.x + nx * rx, this.y + ny * ry, false);
  }

  // Tracking lines to each target
  drawGaze(target) {
    let d = dist(this.x, this.y, target.x, target.y);
    let spacing = 10;
    let offset = (frameCount * 0.8) % spacing; // dots travel towards the person

    push();
    fill(255, 40, 40, 200);
    noStroke();
    for (let s = offset; s < d; s += spacing) {
      let t = s / d;
      text(".", lerp(this.x, target.x, t), lerp(this.y, target.y, t));
    }
    pop();
  }

  // 0 for black background
  display(light = 0) {

    // Look tracking
    let offset = createVector(this.look.x - this.x, this.look.y - this.y);
    let lockedOffset = offset.copy();
    lockedOffset.limit((this.eyeSize - this.pupilSize) / (8 - 3 * this.intensity));

    // Wandering: increases pupil movement and offset.
    // perlin noise
    let rx = this.eyeSize * 0.26;
    let ry = this.eyeSize * 0.1;
    let k = sqrt(sq(offset.x / rx) + sq(offset.y / ry));
    let idleOffset = offset.copy();
    if (k > 1) idleOffset.div(k);

    // Transition between the two as the eye locks on / relaxes
    let pupil = p5.Vector.lerp(idleOffset, lockedOffset, this.intensity);

    // Keep the pupil inside the eye outline when locked on
    let maxX = this.eyeSize / 2 - this.pupilSize * 0.85;
    let maxY = max(0, this.eyeSize * 0.25 - this.pupilSize * 0.85 * 0.75);
    let kk = sqrt(sq(pupil.x / maxX) + sq(pupil.y / maxY));
    if (kk > 1) pupil.div(kk);

    pupil.add(this.x, this.y);

    // Small pupil jitter when locked on (realism)
    pupil.x += random(-0.6, 0.6) * this.intensity;
    pupil.y += random(-0.6, 0.6) * this.intensity;

    // Eye shape and pupil size
    let eyeW = this.eyeSize / 2;
    let eyeH = this.eyeSize * 0.25;
    let irisRadius = this.pupilSize * 0.85;
    let pupilRadius = (this.pupilSize / 2) * (1 - 0.4 * this.intensity); // pupil shrinks to a pinpoint
    let lidShift = 0.08 * this.intensity;                                 // lids narrow only slightly when locked on
    let spacing = 5;

    // Eyelid
    let lidTop = 0.8 - lidShift;
    let lidBottom = 0.92 - lidShift;

    // Overlap limit for ASCII rendering
    let overlap = 1.1;

    // Colours of eye after points are drawn, based on light level and lock intensity
    let lidCol = color(lerp(110, 0, light));
    let irisCol = color(lerp(170, 30, light));
    let pupilCol = lerpColor(color(lerp(90, 20, light)), color(255, 40, 40), this.intensity); // pupil turns red when locked
    let whiteCol = color(255);

    /////////////// ASCIIfying the eye //////////////////
    
    // The eye is drawn as a collection of points
    // ASCII characters are drawn at each point. 

    let reach = sqrt(overlap);
    for (let px = this.x - eyeW * reach; px <= this.x + eyeW * reach; px += spacing) {
      for (let py = this.y - eyeH * reach; py <= this.y + eyeH * reach; py += spacing) {

        let e = sq((px - this.x) / eyeW) + sq((py - this.y) / eyeH);
        if (e > overlap) continue;

        let distToPupil = dist(px, py, pupil.x, pupil.y);
        let distToHighlight = dist(px, py, pupil.x - 6, pupil.y - 6);

        // Pupil, Iris and Eye glint
        if (distToHighlight < 3) {
          fill(whiteCol);
          text("#", px, py);        // Glint
          continue;
        } else if (distToPupil < pupilRadius) {
          fill(pupilCol);
          text("#", px, py);        // Pupil
          continue;
        } else if (distToPupil < irisRadius) {
          fill(irisCol);
          text("o", px, py);        // Iris
          continue;
        }

        // Outside eye 
        if (e > 1) continue;

        let lidStart = (py < this.y) ? lidTop : lidBottom;
        if (e > lidStart) {
          fill(lidCol);
          text(".", px, py);        // Eyelid
        } else {
          fill(whiteCol);
          text(".", px, py);        // White of the eye
        }
      }
    }
  }
}