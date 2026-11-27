class Eye {
  constructor(x, y, eyeSize, pupilSize) {
    this.x = x;
    this.y = y;
    this.eyeSize = eyeSize;
    this.pupilSize = pupilSize;
  }

  // Check Edges Function
  checkEdges() {
    let r = this.eyeSize / 2;
    this.x = constrain(this.x, r, width - r);
    this.y = constrain(this.y, r, height - r);
  }

  display() {

    // Mouse Tracking
    let pupil = createVector(mouseX, mouseY);
    pupil.sub(this.x, this.y);
    pupil.limit((this.eyeSize - this.pupilSize) / 8);
    pupil.add(this.x, this.y);

    let eyeW = this.eyeSize / 2;            // Eye width
    let eyeH = this.eyeSize * 0.25;         // Eye height
    let irisRadius = this.pupilSize * 0.85; // Iris size
    let spacing = 5;                        // Spacing

    // Applying ASCII Grid over the eye shape
    for (let px = this.x - eyeW; px <= this.x + eyeW; px += spacing) {
      for (let py = this.y - eyeH; py <= this.y + eyeH; py += spacing) {

        let e = sq((px - this.x) / eyeW) + sq((py - this.y) / eyeH);
        if (e > 1) continue; // outside the eye, skip

        let distToPupil = dist(px, py, pupil.x, pupil.y);
        let distToHighlight = dist(px, py, pupil.x - 6, pupil.y - 6);

        // Eyelid
        let lidStart = (py < this.y) ? 0.55 : 0.8;

        if (distToHighlight < 3) {
          fill(255);
          text("#", px, py);        // Light dot
        } else if (distToPupil < this.pupilSize / 2) {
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