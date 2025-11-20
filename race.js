// ====== Globals ======
const canvas = document.getElementById('trackCanvas');
const ctx    = canvas.getContext('2d');
const info   = document.getElementById('raceInfo');
canvas.width  = window.innerWidth;
canvas.height = window.innerHeight;

// ====== Racer Class ======
class Racer {
  constructor(name, color, attrs) {
    this.name        = name;
    this.color       = color;
    this.maxSpeed    = attrs.maxSpeed;    // pixels per second
    this.acceleration= attrs.acceleration;// px/s²
    this.endurance   = attrs.endurance;   // total energy
    this.stamina     = attrs.stamina;     // how fast energy depletes
    this.position    = 0;                 // current track distance
    this.speed       = 0;                 // current speed
    this.finished    = false;
    this.variability = 4.95;
    this.finishTime  = 0;
  }

  update(dt, trackLength, time) {
    // Fatigue effect
    const distanceFrac = this.position / trackLength;
    const fatigueDrop = distanceFrac * (1 - this.endurance) / this.stamina;
    const fatigueFactor = Math.max(0.1, 1 - fatigueDrop);

    // Accelerate
    const jitter = (Math.random()*2 - 1) * this.variability;  
    let effectiveAcc = this.acceleration * (1 + jitter);

    this.speed += effectiveAcc * dt;

    // cap speed by fatigued maxSpeed
    const cappedSpeed = this.maxSpeed * fatigueFactor;

    if (this.speed > cappedSpeed) {
        this.speed = cappedSpeed;
    }

    if (this.speed <= 0) {
      this.speed = 1;
    }

    // Move
    this.position += this.speed * dt;
    // Check finish
    if (this.position >= trackLength) {
      this.position = trackLength;
      this.finished = true;
      this.finishTime = time;
    }
  }

  draw(y) {
    // calculate X position
    const x = (this.position / race.trackLength) * (canvas.width - 100) + 50;

    // draw name
    ctx.fillStyle    = '#fff';
    ctx.font         = '14px sans-serif';
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(this.name, x, y - 15);

    // draw racer circle
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ====== Race Manager ======
const race = {
  racers: [],
  trackLength: 1000,  // in arbitrary distance units
  startTime: null,
  finishedCount: 0,

  init() {
    // Example racers
    //this.racers.push(new Racer('Bolt',  '#FFD700', { maxSpeed: 300, acceleration: 80, endurance: 0.95, stamina: 1 }));
    //this.racers.push(new Racer('Flash', '#00CED1', { maxSpeed: 280, acceleration: 90, endurance: 0.90, stamina: 1.1 }));
    //this.racers.push(new Racer('Dash',  '#FF69B4', { maxSpeed: 250, acceleration: 100, endurance: 0.85, stamina: 1.2 }));
    //this.racers.push(new Racer('Zoom',  '#ADFF2F', { maxSpeed: 270, acceleration: 70, endurance: 0.98, stamina: 0.9 }));
    this.racers.push(new Racer('Bolt',  '#FFD700', { maxSpeed: 300, acceleration: 100, endurance: 0.90, stamina: 1.8 }));
    this.racers.push(new Racer('Flash', '#00CED1', { maxSpeed: 300, acceleration: 100, endurance: 0.90, stamina: 1.8 }));
    this.racers.push(new Racer('Dash',  '#FF69B4', { maxSpeed: 300, acceleration: 100, endurance: 0.90, stamina: 1.8 }));
    this.racers.push(new Racer('Zoom',  '#ADFF2F', { maxSpeed: 300, acceleration: 100, endurance: 0.90, stamina: 1.8 }));
    this.racers.push(new Racer('Boomer',  '#E6E6FA', { maxSpeed: 300, acceleration: 100, endurance: 0.90, stamina: 1.8 }));
    
    this.startTime = performance.now();
    requestAnimationFrame(this.loop.bind(this));
  },

  loop(timestamp) {
    const dt = (timestamp - (this.lastTime || timestamp)) / 1000;
    this.lastTime = timestamp;

    // clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // --- Draw Track Lanes ---
    const heightOffset = 200;
    const laneHeight = 50;
    const trackTop   = heightOffset - 20;
    const trackBottom= heightOffset + (this.racers.length - 1) * laneHeight + 20;

    // horizontal lane dividers
    ctx.strokeStyle = '#555';
    ctx.lineWidth   = 1;
    for (let i = 0; i <= this.racers.length; i++) {
        const y = heightOffset + i*laneHeight - laneHeight/2;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }

    // start & finish lines
    const startX  = 50;
    const finishX = canvas.width - 50;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth   = 3;

    // start line
    ctx.beginPath();
    ctx.moveTo(startX, trackTop);
    ctx.lineTo(startX, trackBottom);
    ctx.stroke();

    // finish line
    ctx.beginPath();
    ctx.moveTo(finishX, trackTop);
    ctx.lineTo(finishX, trackBottom);
    ctx.stroke();

    // update & draw
    this.finishedCount = 0;
    this.racers.forEach((r, i) => {
      if (!r.finished) { 
        r.update(dt, this.trackLength, (this.lastTime - this.startTime)/1000);
      }
      else { 
        this.finishedCount++;
      }
      r.draw((heightOffset) + (i * 50));
    });

    // info panel
    this.renderInfo();

    // continue or stop
    if (this.finishedCount < this.racers.length) {
      requestAnimationFrame(this.loop.bind(this));
    } else {
      this.showResults();
    }
  },

  renderInfo() {
    let html = `<strong>Time:</strong> ${((this.lastTime - this.startTime)/1000).toFixed(2)}s<br/>`;
    this.racers.forEach(r => {
      html += `${r.name}: ${(r.position/this.trackLength*100).toFixed(1)}% (${r.speed.toFixed(2)}s)<br/>`;
    });
    info.innerHTML = html;
  },

  showResults() {
    const sorted = this.racers.slice().sort((a,b)=>a.finishTime - b.finishTime);
    let html = '<h2>Results</h2><ol>';
    sorted.forEach(r=> html += `<li>${r.name}: ${r.finishTime.toFixed(4)}s</li>`);
    html += '</ol>';
    info.innerHTML = html;
  }
};

// Kick off the race
window.onload = () => race.init();
