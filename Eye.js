class Eye {
  constructor(x, y, eyeSize, pupilSize) {
    this.x = x;
    this.y = y;
    this.eyeSize = eyeSize;
    this.pupilSize = pupilSize;
    this.look = createVector(x, y); // where the eye is currently looking (smoothed)
    this.intensity = 0;             // 0 = relaxed, 1 = locked onto someone
    this.seed = random(1000);       // gives each eye its own wandering path
  }

  // Check Edges Function
  checkEdges() {
    let r = this.eyeSize / 2;
    this.x = constrain(this.x, r, width - r);
    this.y = constrain(this.y, r, height - r);
  }

  // Look at a point. locked = true when it's a real person (eye gets more aggressive)
  lookAt(tx, ty, locked) {
    this.intensity = lerp(this.intensity, locked ? 1 : 0, 0.08);

    // Relaxed eyes drift, locked eyes snap
    let speed = lerp(0.15, 0.4, this.intensity);
    this.look.x = lerp(this.look.x, tx, speed);
    this.look.y = lerp(this.look.y, ty, speed);
  }

  // Slow noise-driven searching, used when nobody is in view
  wander() {
    let t = frameCount * 0.007; // lower = slower
    let rx = this.eyeSize * 0.26; // how far the pupil can roam sideways
    let ry = this.eyeSize * 0.1;  // ...and up/down

    // noise mostly sits near the middle, so stretch it to use the full range
    let nx = constrain((noise(this.seed, t) - 0.5) * 3, -1, 1);
    let ny = constrain((noise(this.seed + 100, t) - 0.5) * 3, -1, 1);

    this.lookAt(this.x + nx * rx, this.y + ny * ry, false);
  }

  // Line of dots running from the eye to the person it is watching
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

  display() {

    // Look Tracking
    let offset = createVector(this.look.x - this.x, this.look.y - this.y);

    // Locked on: short, circular reach (direction matters more than distance)
    let lockedOffset = offset.copy();
    lockedOffset.limit((this.eyeSize - this.pupilSize) / (8 - 3 * this.intensity));

    // Searching: wide oval reach, so the pupil visibly roams around the eye
    let rx = this.eyeSize * 0.26;
    let ry = this.eyeSize * 0.1;
    let k = sqrt(sq(offset.x / rx) + sq(offset.y / ry));
    let idleOffset = offset.copy();
    if (k > 1) idleOffset.div(k);

    // Blend between the two as the eye locks on / relaxes
    let pupil = p5.Vector.lerp(idleOffset, lockedOffset, this.intensity);
    pupil.add(this.x, this.y);

    // Tiny tremor when locked on, so the stare feels alive
    pupil.x += random(-0.6, 0.6) * this.intensity;
    pupil.y += random(-0.6, 0.6) * this.intensity;

    let eyeW = this.eyeSize / 2;            // Eye width
    let eyeH = this.eyeSize * 0.25;         // Eye height
    let irisRadius = this.pupilSize * 0.85; // Iris size
    let pupilRadius = (this.pupilSize / 2) * (1 - 0.4 * this.intensity); // Pupil shrinks to a pinpoint
    let lidShift = 0.2 * this.intensity;    // Eyelids narrow into a glare
    let spacing = 5;                        // Spacing

    // Applying ASCII Grid over the eye shape
    for (let px = this.x - eyeW; px <= this.x + eyeW; px += spacing) {
      for (let py = this.y - eyeH; py <= this.y + eyeH; py += spacing) {

        let e = sq((px - this.x) / eyeW) + sq((py - this.y) / eyeH);
        if (e > 1) continue; // outside the eye, skip

        let distToPupil = dist(px, py, pupil.x, pupil.y);
        let distToHighlight = dist(px, py, pupil.x - 6, pupil.y - 6);

        // Eyelid
        let lidStart = ((py < this.y) ? 0.55 : 0.8) - lidShift;

        if (distToHighlight < 3) {
          fill(255);
          text("#", px, py);        // Light dot
        } else if (distToPupil < pupilRadius) {
          fill(0);
          text("#", px, py);        // Pupil
        } else if (distToPupil < irisRadius) {
          fill(0);
          text("o", px, py);        // Iris
        } else if (e > lidStart) {
          fill(0);
          text(".", px, py);        // Eyelid
        } else {
          fill(255);
          text(".", px, py);        // White
        }
      }
    }
  }
}