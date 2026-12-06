//////////////////// THE ALL SEEING ///////////////////
// Main Sketch
// Loads the webcam, creates the Tracker, NoiseField and Eye objects, and runs the main draw loop.

let eyes = []; //Eye array
let tracker; // Tracker Object
let noiseField; // Noise Field Background
let showGazeLines = true;  // dotted red lines
let showLabels = true; // red boxes
let forceNoise = false;

// Eye Size and Amount
let eyeSize = 125;
let eyeCount = 6;

// Canvas
function setup() {
  createCanvas(windowWidth, windowHeight);

// Spawn eyes and noise field
  spawnEyes(); 
  noiseField = new NoiseField();

  // Webcam + body tracking
  tracker = new Tracker();
  tracker.start();

  // ASCII settings
  textFont("monospace");
  textAlign(CENTER, CENTER);
  textSize(8);
  noStroke();
}

// Scatter eyes randomly, respawning any that would overlap or leave the canvas.
function spawnEyes() {
  let attempts = 0;
  while (eyes.length < eyeCount && attempts < 1000) {
    attempts++;
    let e = new Eye(random(width), random(height), eyeSize, 30);
    e.checkEdges();

    // Proximity and overlap check
    let tooClose = false;
    for (let i = 0; i < eyes.length; i++) {
      let dx = abs(e.x - eyes[i].x);
      let dy = abs(e.y - eyes[i].y);
      if (dx < eyeSize * 0.9 && dy < eyeSize * 0.45) tooClose = true;
    }
    if (!tooClose) eyes.push(e);
  }
}

// Draw the scene - Noise field, Eyes, Gaze lines and Boxes, and Debug info
function draw() {
  background(0);

  tracker.update();

  // Noise field 
  let amount = forceNoise ? 1 : tracker.fieldAmount;
  noiseField.update(amount);
  noiseField.display(amount);

  // Share/divide eyes between all people currently tracked
  // If no one is in the scene, the eyes wander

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

// D = webcam preview (debug)
// N = Force noise field on

function keyPressed() {
  if (key === "d" || key === "D") tracker.debug = !tracker.debug;
  if (key === "n" || key === "N") forceNoise = !forceNoise;
}