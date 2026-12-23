const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const screens = {
    title: document.getElementById('title-screen'),
    instructions: document.getElementById('instructions-screen'),
    play: document.getElementById('play-screen')
};

function showScreen(name) {
    for (const [screenName, screen] of Object.entries(screens)) {
        screen.hidden = screenName !== name;
    }
    const heading = screens[name].querySelector('h1, h2');
    heading.focus?.({ preventScroll: true });
}

document.getElementById('play-button').addEventListener('click', () => showScreen('play'));
document.getElementById('instructions-button').addEventListener('click', () => showScreen('instructions'));
document.getElementById('back-button').addEventListener('click', () => showScreen('title'));
document.getElementById('restart-button').addEventListener('click', () => showScreen('title'));

function resizeCanvas() {
    const bounds = canvas.getBoundingClientRect();
    const pixelRatio = window.devicePixelRatio || 1;
    canvas.width = Math.round(bounds.width * pixelRatio);
    canvas.height = Math.round(bounds.height * pixelRatio);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    drawBackground();
}

function drawBackground() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    ctx.fillStyle = '#171411';
    ctx.fillRect(0, 0, width, height);

    const ambient = ctx.createRadialGradient(width * 0.76, height * 0.51, 8, width * 0.76, height * 0.51, width * 0.54);
    ambient.addColorStop(0, 'rgba(230, 91, 24, .26)');
    ambient.addColorStop(.34, 'rgba(124, 48, 20, .13)');
    ambient.addColorStop(1, 'rgba(14, 11, 9, 0)');
    ctx.fillStyle = ambient;
    ctx.fillRect(0, 0, width, height);

    const scale = Math.min(width / 960, height / 640);
    ctx.save();
    ctx.translate(width * .76 - 220 * scale, height * .52 - 235 * scale);
    ctx.scale(scale, scale);

    // Soot-dark brickwork around the furnace mouth.
    ctx.fillStyle = '#211b16';
    ctx.fillRect(0, 0, 440, 410);
    ctx.strokeStyle = 'rgba(143, 104, 75, .12)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 9; row++) {
        const y = row * 46;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(440, y);
        ctx.stroke();
        for (let x = row % 2 ? -20 : 0; x < 440; x += 88) {
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x, y + 46);
            ctx.stroke();
        }
    }

    // Arched furnace and its ember-lit interior.
    ctx.beginPath();
    ctx.moveTo(84, 410);
    ctx.lineTo(84, 214);
    ctx.arc(220, 214, 136, Math.PI, 0);
    ctx.lineTo(356, 410);
    ctx.closePath();
    ctx.fillStyle = '#0d0b09';
    ctx.fill();
    ctx.strokeStyle = '#554235';
    ctx.lineWidth = 13;
    ctx.stroke();
    const fire = ctx.createRadialGradient(220, 315, 8, 220, 315, 120);
    fire.addColorStop(0, '#ffbf5d');
    fire.addColorStop(.22, '#e76b27');
    fire.addColorStop(.62, 'rgba(143, 48, 19, .72)');
    fire.addColorStop(1, 'rgba(42, 19, 12, 0)');
    ctx.fillStyle = fire;
    ctx.fillRect(94, 220, 252, 190);
    ctx.fillStyle = '#0a0908';
    ctx.fillRect(75, 383, 290, 34);

    // Heavy anvil silhouette in front of the hearth.
    ctx.fillStyle = '#282725';
    ctx.beginPath();
    ctx.moveTo(104, 452); ctx.lineTo(337, 452); ctx.lineTo(315, 478);
    ctx.lineTo(267, 484); ctx.lineTo(283, 544); ctx.lineTo(303, 565);
    ctx.lineTo(131, 565); ctx.lineTo(153, 544); ctx.lineTo(169, 484);
    ctx.lineTo(124, 478); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#48423a';
    ctx.beginPath();
    ctx.moveTo(104, 452); ctx.lineTo(337, 452); ctx.lineTo(363, 433);
    ctx.lineTo(301, 423); ctx.lineTo(270, 434); ctx.lineTo(172, 434);
    ctx.lineTo(139, 421); ctx.lineTo(83, 433); ctx.closePath(); ctx.fill();

    ctx.restore();
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
