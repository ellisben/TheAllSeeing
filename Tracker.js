///////////////////// ML5 BODY TRACKING //////////////////////
// Model loading and detectStart() using ml5.js bodyPose
// (https://docs.ml5js.org/)
// Nearest person matching, lock on timer and noise field control. 

class Tracker {
  constructor() {
    this.video = null;
    this.model = null;
    this.ready = false; // once the model has loaded
    this.people = []; // tracked people
    this.nextId = 1;
    this.minConfidence = 0.3; 
    this.matchDist = 150;
    this.keepTime = 700;
    this.debug = false; // D to debug

    // Use the nose as the target point for each person, or the average of all visible keypoints.
    this.useNose = false;

    // Lock-on time controls. The longer the lock on, the more the noise field shows. 
    // Resets the noise field when the person leaves the frame. 
    this.startDelay = 3;
    this.fullTime = 30;
    this.fieldAmount = 0;
    this.longestLock = 0;
  }

  // Start the webcam and load the model
  start() {
    this.video = createCapture(VIDEO);
    this.video.size(640, 480);
    this.video.hide();

    // Load MoveNet so it can detect multiple people at once. 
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
      let found = this.analysePose(poses[i]);
      if (!found) continue;

      // Detects if the person has already been tracked, thus locking on again.
      let match = null;
      let bestDist = this.matchDist;
      for (let j = 0; j < this.people.length; j++) {
        let p = this.people[j];
        if (used.includes(p)) continue;
        let d = dist(found.x, found.y, p.x, p.y);
        if (d < bestDist) {
          bestDist = d;
          match = p;
        }
      }

      // If match: update their position and lastSeen time.
      if (match) {
        match.x = lerp(match.x, found.x, 0.6);
        match.y = lerp(match.y, found.y, 0.6);
        match.lastSeen = now;
        used.push(match);
      } else {
        let p = { id: this.nextId++, x: found.x, y: found.y, firstSeen: now, lastSeen: now };
        this.people.push(p);
        used.push(p);
      }
    }
  }

  // Forget previous people after keepTime milliseconds, then update the noise field level.
  update() {
    let now = millis();
    this.people = this.people.filter((p) => now - p.lastSeen < this.keepTime);

    // The person who has been locked on the longest takes priority for the noise field. 
    let longest = 0;
    for (let i = 0; i < this.people.length; i++) {
      longest = max(longest, (now - this.people[i].firstSeen) / 1000);
    }
    this.longestLock = longest;
    let target = constrain(map(longest, this.startDelay, this.fullTime, 0, 1), 0, 1);
    this.fieldAmount = lerp(this.fieldAmount, target, 0.05);
  }

  // Keypoint Analysis. Either the nose or the average of their visible keypoints
  analysePose(pose) {
    let sumX = 0, sumY = 0, count = 0;
    let nose = null;

    for (let i = 0; i < pose.keypoints.length; i++) {
      let k = pose.keypoints[i];
      if (k.confidence < this.minConfidence) continue;

      if (k.name === "nose") nose = k;
      sumX += k.x;
      sumY += k.y;
      count++;
    }

    if (count === 0) return null;

    let point = (this.useNose && nose)
      ? this.toCanvas(nose.x, nose.y)
      : this.toCanvas(sumX / count, sumY / count);

    return { x: point.x, y: point.y };
  }

  // Converts the web cams pixels to the canvas pixels. Flipped horizontally to match webcam preview.
  toCanvas(vx, vy) {
    return {
      x: width - (vx / this.video.width) * width,
      y: (vy / this.video.height) * height
    };
  }

  // Red targeting box and time label on every person being watched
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

      // Locked on timer
      let secs = floor((millis() - p.firstSeen) / 1000);
      let clock = nf(floor(secs / 60), 2) + ":" + nf(secs % 60, 2);

      noStroke();
      fill(0);
      rect(p.x - 38, p.y - 52, 76, 14);
      rect(p.x - 38, p.y + 38, 76, 14);
      rect(p.x - 38, p.y + 54, 76, 14);
      fill(255, 40, 40);
      text("SUBJECT " + nf(p.id, 2), p.x, p.y - 45);
      if (flicker) text("LOCKED", p.x, p.y + 45);
      text("OBSERVED " + clock, p.x, p.y + 61);
    }
    pop();
  }

  // Debug webcam display (D)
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
    let status = this.ready
      ? "people: " + this.people.length + "  lock: " + nf(this.longestLock, 1, 1) + "s  field: " + nf(this.fieldAmount, 1, 2)
      : "loading model...";
    text(status, width - w + 4, h + 4);
    pop();
  }
}