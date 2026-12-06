// ---------- BODY TRACKER (webcam + ml5 bodyPose) ----------
class Tracker {
  constructor() {
    this.video = null;
    this.model = null;
    this.ready = false;       // true once the model has loaded
    this.people = [];         // tracked people, oldest first
    this.nextId = 1;
    this.minConfidence = 0.3;
    this.matchDist = 150;
    this.keepTime = 700;
    this.debug = false;       // D to debug
  }

  // Start the webcam and load the model
  start() {
    this.video = createCapture(VIDEO);
    this.video.size(640, 480);
    this.video.hide();

    // MULTIPOSE_LIGHTNING can follow several people at once
    this.model = ml5.bodyPose("MoveNet", { modelType: "MULTIPOSE_LIGHTNING" }, () => {
      this.ready = true;
      this.model.detectStart(this.video, (poses) => this.gotPoses(poses));
    });
  }

  // Runs every time the model finishes looking at a webcam frame
  gotPoses(poses) {
    let now = millis();
    let used = [];

    for (let i = 0; i < poses.length; i++) {
      let point = this.findPoint(poses[i]);
      if (!point) continue;

      // Is this someone we were already following? (nearest unmatched person)
      let match = null;
      let bestDist = this.matchDist;
      for (let j = 0; j < this.people.length; j++) {
        let p = this.people[j];
        if (used.includes(p)) continue;
        let d = dist(point.x, point.y, p.x, p.y);
        if (d < bestDist) {
          bestDist = d;
          match = p;
        }
      }

      if (match) {
        match.x = lerp(match.x, point.x, 0.6);
        match.y = lerp(match.y, point.y, 0.6);
        match.lastSeen = now;
        used.push(match);
      } else {
        let p = { id: this.nextId++, x: point.x, y: point.y, lastSeen: now };
        this.people.push(p);
        used.push(p);
      }
    }
  }

  // Forget anyone who hasn't been seen for a while (call every frame from draw)
  update() {
    let now = millis();
    this.people = this.people.filter((p) => now - p.lastSeen < this.keepTime);
  }

  // Pick one point to represent a person: the nose, otherwise the middle of whatever is visible
  findPoint(pose) {
    let sumX = 0;
    let sumY = 0;
    let count = 0;

    for (let i = 0; i < pose.keypoints.length; i++) {
      let k = pose.keypoints[i];
      if (k.confidence < this.minConfidence) continue;

      if (k.name === "nose") {
        return this.toCanvas(k.x, k.y);
      }
      sumX += k.x;
      sumY += k.y;
      count++;
    }

    if (count === 0) return null;
    return this.toCanvas(sumX / count, sumY / count);
  }

  // Webcam pixels -> canvas pixels (x is mirrored so moving right makes the eyes look right)
  toCanvas(vx, vy) {
    return {
      x: width - (vx / this.video.width) * width,
      y: (vy / this.video.height) * height
    };
  }

  // Red targeting box + label on every person being watched
  displayLabels() {
    push();
    textFont("monospace");
    textSize(10);
    textAlign(CENTER, CENTER);

    for (let i = 0; i < this.people.length; i++) {
      let p = this.people[i];
      let flicker = frameCount % 30 < 20; // blinking "LOCKED"

      noFill();
      stroke(255, 40, 40);
      rect(p.x - 35, p.y - 35, 70, 70);

      noStroke();
      fill(0);
      rect(p.x - 38, p.y - 52, 76, 14);
      rect(p.x - 38, p.y + 38, 76, 14);
      fill(255, 40, 40);
      text("SUBJECT " + nf(p.id, 2), p.x, p.y - 45);
      if (flicker) text("LOCKED", p.x, p.y + 45);
    }
    pop();
  }

  // Small webcam preview with tracked points, for testing
  displayDebug() {
    if (!this.debug || !this.video) return;

    let w = 160;
    let h = 120;

    // Mirrored preview
    push();
    translate(width, 0);
    scale(-1, 1);
    image(this.video, 0, 0, w, h);
    pop();

    push();
    noFill();
    stroke(255, 0, 0);
    rect(width - w, 0, w, h);
    noStroke();
    fill(255);
    textAlign(LEFT, TOP);
    textSize(10);
    text(this.ready ? "people: " + this.people.length : "loading model...", width - w + 4, h + 4);
    pop();
  }
}