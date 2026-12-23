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
    const scale = Math.max(.64, Math.min(1.05, Math.sqrt((width / 960) * (height / 640))));
    const floorY = height * .83;

    ctx.fillStyle = '#171513';
    ctx.fillRect(0, 0, width, height);

    const wallGlow = ctx.createRadialGradient(width * .76, height * .57, 5, width * .76, height * .57, width * .58);
    wallGlow.addColorStop(0, 'rgba(226, 91, 27, .25)');
    wallGlow.addColorStop(.38, 'rgba(130, 50, 21, .12)');
    wallGlow.addColorStop(1, 'rgba(14, 11, 9, 0)');
    ctx.fillStyle = wallGlow;
    ctx.fillRect(0, 0, width, height);

    const brickWidth = 94 * scale;
    const brickHeight = 43 * scale;
    ctx.lineWidth = Math.max(1, scale);
    ctx.strokeStyle = 'rgba(159, 124, 94, .14)';
    for (let row = 0; row * brickHeight < floorY; row++) {
        const y = row * brickHeight + height * .045;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
        const offset = row % 2 ? brickWidth / 2 : 0;
        for (let x = offset; x < width; x += brickWidth) {
            ctx.beginPath();
            ctx.moveTo(x, y - brickHeight);
            ctx.lineTo(x, y);
            ctx.stroke();
        }
    }

    function drawPipe(points, thickness = 15 * scale) {
        ctx.beginPath();
        ctx.moveTo(points[0][0], points[0][1]);
        for (let index = 1; index < points.length; index++) ctx.lineTo(points[index][0], points[index][1]);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#0b0b0b';
        ctx.lineWidth = thickness + 7 * scale;
        ctx.stroke();
        ctx.strokeStyle = '#4e4a44';
        ctx.lineWidth = thickness;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(205, 190, 169, .28)';
        ctx.lineWidth = Math.max(1, thickness * .14);
        ctx.stroke();
        for (const [x, y] of points.slice(1, -1)) {
            ctx.beginPath();
            ctx.arc(x, y, thickness * .72, 0, Math.PI * 2);
            ctx.fillStyle = '#665b4d';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(x, y, thickness * .42, 0, Math.PI * 2);
            ctx.fillStyle = '#242321';
            ctx.fill();
        }
    }

    function drawLamp(x, y, radius) {
        const halo = ctx.createRadialGradient(x, y, 1, x, y, radius * 4);
        halo.addColorStop(0, 'rgba(255, 156, 66, .35)');
        halo.addColorStop(1, 'rgba(239, 103, 34, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(x - radius * 4, y - radius * 4, radius * 8, radius * 8);
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = '#ffb85e';
        ctx.shadowColor = '#f0782e';
        ctx.shadowBlur = radius * 2;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(x, y, radius * .42, 0, Math.PI * 2);
        ctx.fillStyle = '#fff0bc';
        ctx.fill();
    }

    function drawPlatform(x, y, platformWidth) {
        const thickness = 13 * scale;
        ctx.fillStyle = '#10100f';
        ctx.fillRect(x, y + thickness, platformWidth, 38 * scale);
        ctx.fillStyle = '#55514a';
        ctx.fillRect(x, y, platformWidth, thickness);
        ctx.fillStyle = '#a39a8b';
        ctx.fillRect(x, y, platformWidth, 2 * scale);
        ctx.fillStyle = '#272624';
        for (let legX = x + 18 * scale; legX < x + platformWidth; legX += 58 * scale) {
            ctx.fillRect(legX, y + thickness, 5 * scale, 39 * scale);
        }
        for (const boltX of [x + 10 * scale, x + platformWidth - 10 * scale]) {
            ctx.beginPath();
            ctx.arc(boltX, y + thickness / 2, 2.1 * scale, 0, Math.PI * 2);
            ctx.fillStyle = '#c0a174';
            ctx.fill();
        }
    }

    function drawFurnace(centerX, baseY, furnaceScale) {
        ctx.save();
        ctx.translate(centerX - 120 * furnaceScale, baseY - 320 * furnaceScale);
        ctx.scale(furnaceScale, furnaceScale);
        ctx.fillStyle = '#362d25';
        ctx.fillRect(0, 86, 240, 234);
        ctx.strokeStyle = 'rgba(194, 147, 105, .32)';
        ctx.lineWidth = 3;
        for (let y = 95; y < 315; y += 35) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(240, y); ctx.stroke();
        }
        for (let row = 0; row < 7; row++) {
            const x = row % 2 ? 30 : 0;
            for (let brickX = x; brickX < 240; brickX += 60) {
                const y = 95 + row * 35;
                ctx.beginPath(); ctx.moveTo(brickX, y); ctx.lineTo(brickX, y + 35); ctx.stroke();
            }
        }
        ctx.beginPath();
        ctx.moveTo(34, 320);
        ctx.lineTo(34, 118);
        ctx.arc(120, 118, 86, Math.PI, 0);
        ctx.lineTo(206, 320);
        ctx.closePath();
        ctx.fillStyle = '#15110e';
        ctx.fill();
        ctx.strokeStyle = '#74604b';
        ctx.lineWidth = 18;
        ctx.stroke();
        const fire = ctx.createRadialGradient(120, 256, 4, 120, 256, 115);
        fire.addColorStop(0, '#ffe18a');
        fire.addColorStop(.2, '#ff9d3e');
        fire.addColorStop(.54, '#b63c19');
        fire.addColorStop(1, 'rgba(53, 20, 11, 0)');
        ctx.fillStyle = fire;
        ctx.fillRect(42, 152, 156, 164);
        ctx.fillStyle = '#0a0908';
        ctx.fillRect(20, 294, 200, 29);
        ctx.fillStyle = '#6c5b49';
        ctx.fillRect(8, 318, 224, 12);
        ctx.fillStyle = '#292725';
        ctx.fillRect(32, 330, 18, 20);
        ctx.fillRect(190, 330, 18, 20);
        ctx.restore();
    }

    function drawBellows(centerX, baseY) {
        ctx.save();
        ctx.translate(centerX, baseY);
        ctx.scale(scale, scale);
        ctx.strokeStyle = '#4a4138';
        ctx.lineWidth = 12;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-106, -28); ctx.lineTo(-158, -51); ctx.stroke();
        ctx.fillStyle = '#38302a';
        ctx.beginPath();
        ctx.moveTo(-96, -72); ctx.lineTo(-32, -93); ctx.lineTo(78, -56);
        ctx.lineTo(95, -24); ctx.lineTo(22, -2); ctx.lineTo(-79, -34); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#806143';
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.strokeStyle = '#171514';
        ctx.lineWidth = 3;
        for (let fold = 0; fold < 5; fold++) {
            const foldX = -70 + fold * 30;
            ctx.beginPath(); ctx.moveTo(foldX, -63 + fold * 4); ctx.lineTo(foldX + 9, -23 + fold * 2); ctx.stroke();
        }
        ctx.fillStyle = '#60564a';
        ctx.beginPath(); ctx.moveTo(-112, -78); ctx.lineTo(-88, -85); ctx.lineTo(-76, -34); ctx.lineTo(-100, -27); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(75, -62); ctx.lineTo(99, -50); ctx.lineTo(103, -14); ctx.lineTo(80, -21); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#797064';
        ctx.fillRect(-102, -15, 206, 12);
        ctx.fillStyle = '#292725';
        ctx.fillRect(-72, -3, 13, 30);
        ctx.fillRect(57, -3, 13, 30);
        ctx.restore();
    }

    function drawPyrometer(centerX, centerY) {
        const radius = 42 * scale;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius + 8 * scale, 0, Math.PI * 2);
        ctx.fillStyle = '#11100f';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius + 4 * scale, 0, Math.PI * 2);
        ctx.strokeStyle = '#9a805c';
        ctx.lineWidth = 3 * scale;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.fillStyle = '#282725';
        ctx.fill();
        ctx.strokeStyle = '#c6b48f';
        ctx.lineWidth = Math.max(1, scale);
        for (let tick = 0; tick <= 10; tick++) {
            const angle = Math.PI * .78 + tick * Math.PI * 1.44 / 10;
            const inner = radius * .69;
            const outer = radius * .86;
            ctx.beginPath();
            ctx.moveTo(centerX + Math.cos(angle) * inner, centerY + Math.sin(angle) * inner);
            ctx.lineTo(centerX + Math.cos(angle) * outer, centerY + Math.sin(angle) * outer);
            ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(centerX, centerY + 7 * scale);
        ctx.lineTo(centerX + radius * .48, centerY - radius * .47);
        ctx.strokeStyle = '#fa8a3c';
        ctx.lineWidth = 3 * scale;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(centerX, centerY, 4 * scale, 0, Math.PI * 2);
        ctx.fillStyle = '#e8d5b0';
        ctx.fill();
        ctx.fillStyle = '#dfcda9';
        ctx.font = `bold ${10 * scale}px Arial`;
        ctx.textAlign = 'center';
        ctx.fillText('°C', centerX, centerY + radius * .58);
    }

    drawPipe([[width * .04, height * .16], [width * .93, height * .16], [width * .93, height * .35]], 13 * scale);
    drawPipe([[width * .17, height * .16], [width * .17, height * .34]], 9 * scale);
    drawPipe([[width * .17, height * .46], [width * .17, height * .62], [width * .75, height * .62], [width * .75, height * .55]], 7 * scale);
    drawPipe([[width * .49, height * .16], [width * .49, height * .27], [width * .68, height * .27]], 8 * scale);
    drawLamp(width * .36, height * .265, 5 * scale);
    drawLamp(width * .67, height * .265, 5 * scale);

    const floor = ctx.createLinearGradient(0, floorY, 0, height);
    floor.addColorStop(0, '#39342d');
    floor.addColorStop(.12, '#211f1c');
    floor.addColorStop(1, '#0d0d0c');
    ctx.fillStyle = floor;
    ctx.fillRect(0, floorY, width, height - floorY);
    ctx.strokeStyle = '#74644f';
    ctx.lineWidth = 3 * scale;
    ctx.beginPath(); ctx.moveTo(0, floorY); ctx.lineTo(width, floorY); ctx.stroke();
    ctx.strokeStyle = 'rgba(178, 154, 119, .18)';
    ctx.lineWidth = scale;
    for (let floorX = -height; floorX < width + height; floorX += 90 * scale) {
        ctx.beginPath(); ctx.moveTo(width * .52, floorY); ctx.lineTo(floorX, height); ctx.stroke();
    }
    drawPlatform(width * .025, floorY - 8 * scale, width * .47);
    drawPlatform(width * .65, floorY - 8 * scale, width * .31);

    drawFurnace(width * .12, floorY + 3 * scale, scale * .46);
    drawFurnace(width * .79, floorY + 3 * scale, scale * .94);
    drawBellows(width * .42, floorY - 7 * scale);
    drawPyrometer(width * .17, height * .40);

    ctx.strokeStyle = '#746957';
    ctx.lineWidth = 2 * scale;
    for (let link = 0; link < 7; link++) {
        const chainY = height * .28 + link * 10 * scale;
        ctx.beginPath();
        ctx.ellipse(width * .55, chainY, 3 * scale, 5 * scale, 0, 0, Math.PI * 2);
        ctx.stroke();
    }
    ctx.fillStyle = '#f4a04c';
    for (const [emberX, emberY] of [[.59, .73], [.62, .78], [.57, .80], [.86, .75]]) {
        ctx.beginPath();
        ctx.arc(width * emberX, height * emberY, 1.8 * scale, 0, Math.PI * 2);
        ctx.shadowColor = '#e87832';
        ctx.shadowBlur = 8 * scale;
        ctx.fill();
    }
    ctx.shadowBlur = 0;

    const centerShade = ctx.createRadialGradient(width * .48, height * .5, width * .08, width * .48, height * .5, width * .48);
    centerShade.addColorStop(0, 'rgba(14, 12, 10, .58)');
    centerShade.addColorStop(.68, 'rgba(14, 12, 10, .22)');
    centerShade.addColorStop(1, 'rgba(14, 12, 10, 0)');
    ctx.fillStyle = centerShade;
    ctx.fillRect(0, 0, width, height);
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
