let blockColours = ["#000000",];// "#202020", "#4c4c4b", "#828280", "#908f8b"];
let eyes = [];
let tracker;
let showGazeLines = true;  // dotted lines from each eye to its subject
let showLabels = true;      // red SUBJECT boxes
let backgrounds = [];
let currentBg = 0;
let lastChange = 0;
let changeTime = 10000; // 10 Second Value
let gridSize = 120;
let minSize = 80;
let eyeSize = 125;

function setup() {
  createCanvas(500, 700);

  // Backgrounds 
  let blocks = new BlockBackground(blockColours, gridSize, minSize);
  backgrounds.push(blocks);
  backgrounds.push(new NoiseBackground());
  backgrounds.push(new RippleBackground(eyes));
  backgrounds.push(new LavaBackground(eyes));

  // Assigning each eye with dedicated square of the block grid to spawn on
  let available = blocks.squares.slice();
  while (eyes.length < 6 && available.length > 0) {
    let idx = floor(random(available.length));
    let s = available.splice(idx, 1)[0];
    let newEye = new Eye(s.x + s.size / 2, s.y + s.size / 2, eyeSize, 30);

    // Check Edges Border
    newEye.checkEdges();

    // Boundary Detection
    let tooClose = false;
    for (let i = 0; i < eyes.length; i++) {
      if (dist(newEye.x, newEye.y, eyes[i].x, eyes[i].y) < eyeSize) {
        tooClose = true;
      }
    }

    if (!tooClose) {
      eyes.push(newEye);
    }
  }

  // Webcam + body tracking
  tracker = new Tracker();
  tracker.start();

  // ASCII Settings
  textFont("monospace");
  textAlign(CENTER, CENTER);
  textSize(8);
  noStroke();
}

function draw() {

  // Background Switch
  if (millis() - lastChange > changeTime) {
    currentBg = (currentBg + 1) % backgrounds.length;
    lastChange = millis();
  }

  backgrounds[currentBg].update();
  backgrounds[currentBg].display();

  tracker.update();

  // Share the eyes between everyone in view: eye 0 -> person 0, eye 1 -> person 1, ...
  // then back to person 0 again, so every person is always watched by at least one eye
  let people = tracker.people;
  for (let i = 0; i < eyes.length; i++) {
    let e = eyes[i];

    if (people.length > 0) {
      let target = people[i % people.length];
      e.lookAt(target.x, target.y, true);
      if (showGazeLines) e.drawGaze(target);
    } else {
      e.wander(); // nobody detected: search around slowly
    }
    e.display();
  }

  if (showLabels) tracker.displayLabels();
  tracker.displayDebug();
}

// Press D to show the webcam preview and tracked points
function keyPressed() {
  if (key === "d" || key === "D") {
    tracker.debug = !tracker.debug;
  }
}