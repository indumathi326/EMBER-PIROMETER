const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const screens = {
    title: document.getElementById('title-screen'),
    instructions: document.getElementById('instructions-screen'),
    play: document.getElementById('play-screen')
};
const movementState = document.getElementById('movement-state');
const actionCountDisplay = document.getElementById('action-count');
const gravityDirectionDisplay = document.getElementById('gravity-direction');
const nodeMessage = document.getElementById('node-message');
const nodeSchemes = [
    { label: 'EMBER', glow: '#ff8a35', colors: ['#ffd87d', '#f68c38', '#db4930'] },
    { label: 'TEMPER', glow: '#61d8b6', colors: ['#c6ffe7', '#54e0b0', '#3e9d9b'] },
    { label: 'ARC', glow: '#bd8bff', colors: ['#ffd0f0', '#e77af1', '#9678ff'] }
];
const pyrometerNodes = [...document.querySelectorAll('.pyro-node')].map((button, index) => ({
    button,
    filaments: [...button.querySelectorAll('.filament')],
    spectrumIndex: index
}));
const kilnZones = [...document.querySelectorAll('.kiln-zone')].map((element) => ({
    element,
    index: Number(element.dataset.zone),
    temperature: Number(element.dataset.start),
    safeMin: Number(element.dataset.safeMin),
    safeMax: Number(element.dataset.safeMax),
    scaleMin: Number(element.dataset.scaleMin),
    scaleMax: Number(element.dataset.scaleMax),
    coreLimit: Number(element.dataset.coreLimit),
    warningMargin: Number(element.dataset.warningMargin),
    coreTemperature: Number(element.dataset.start),
    stability: 100,
    value: element.querySelector('.kiln-value'),
    status: element.querySelector('.kiln-status'),
    meter: element.querySelector('.kiln-meter'),
    marker: element.querySelector('.temperature-marker'),
    link: element.querySelector('.kiln-link'),
    coreValue: element.querySelector('.core-temperature'),
    coreMeter: element.querySelector('.core-meter'),
    stabilityValue: element.querySelector('.core-stability-value'),
    stabilityFill: element.querySelector('.core-stability-fill'),
    coreWarning: element.querySelector('.core-warning')
}));
const directionsByKey = {
    arrowup: 'up', w: 'up',
    arrowdown: 'down', s: 'down',
    arrowleft: 'left', a: 'left',
    arrowright: 'right', d: 'right'
};
const pressedDirections = new Set();
const player = { x: 0, y: 0, velocityX: 0, velocityY: 0, facing: 1, state: 'idle', walkPhase: 0, target: null };
const gravityDirections = [
    { x: 0, y: 1, label: 'DOWN' },
    { x: -1, y: 0, label: 'LEFT' },
    { x: 0, y: -1, label: 'UP' },
    { x: 1, y: 0, label: 'RIGHT' }
];
let gameActive = false;
let previousFrame = 0;
let activeKilnIndex = 0;
let actionCount = 0;
let gravityIndex = 0;

function recordAction() {
    actionCount += 1;
    actionCountDisplay.textContent = String(actionCount);
    if (actionCount % 5 === 0) shiftGravity();
}

function shiftGravity() {
    gravityIndex = (gravityIndex + 1) % gravityDirections.length;
    gravityDirectionDisplay.textContent = gravityDirections[gravityIndex].label;
    player.target = null;
}

function resetPlayerPosition() {
    const bounds = getPlayerBounds();
    player.x = (bounds.minX + bounds.maxX) / 2;
    player.y = (bounds.minY + bounds.maxY) / 2;
    const gravity = gravityDirections[gravityIndex];
    if (gravity.x < 0) player.x = bounds.minX;
    if (gravity.x > 0) player.x = bounds.maxX;
    if (gravity.y < 0) player.y = bounds.minY;
    if (gravity.y > 0) player.y = bounds.maxY;
    player.velocityX = 0;
    player.velocityY = 0;
}

function getPlayerBounds() {
    const scale = getPlayerScale();
    const bodyLength = 92 * scale;
    const bodyWidth = 24 * scale;
    const gravity = gravityDirections[gravityIndex];
    const minX = gravity.x > 0 ? bodyLength : bodyWidth;
    const maxX = canvas.clientWidth - (gravity.x < 0 ? bodyLength : bodyWidth);
    const minY = gravity.y > 0 ? bodyLength : bodyWidth;
    const maxY = canvas.clientHeight - (gravity.y < 0 ? bodyLength : bodyWidth);
    return {
        minX,
        maxX: Math.max(minX, maxX),
        minY,
        maxY: Math.max(minY, maxY)
    };
}

function updateNodeDisplay(node) {
    const scheme = nodeSchemes[node.spectrumIndex];
    node.button.querySelector('.node-spectrum').textContent = scheme.label;
    node.button.querySelector('.node-shell').style.setProperty('--node-glow', scheme.glow);
    node.filaments.forEach((filament, index) => {
        filament.style.setProperty('--filament-color', scheme.colors[index]);
    });
}

function updateKilnDisplay(zone) {
    const isCold = zone.temperature < zone.safeMin;
    const isHot = zone.temperature > zone.safeMax;
    const status = isCold ? 'TOO COOL' : isHot ? 'TOO HOT' : 'IN RANGE';
    const position = ((zone.temperature - zone.scaleMin) / (zone.scaleMax - zone.scaleMin)) * 100;
    const roundedCoreTemperature = Math.round(zone.coreTemperature);
    const roundedStability = Math.round(zone.stability);
    const approachingLimit = zone.coreTemperature >= zone.coreLimit - zone.warningMargin;
    const coreAtLimit = zone.coreTemperature >= zone.coreLimit - .5;
    const heatLocked = zone.temperature >= zone.coreLimit;
    const stabilityLow = zone.stability < 30;
    const warning = coreAtLimit
        ? 'CORE AT LIMIT · HEAT LOCKED'
        : heatLocked
            ? 'HEAT LOCKED · CORE SAFE'
        : approachingLimit
            ? 'APPROACHING CORE LIMIT · REDUCE HEAT'
            : stabilityLow
                ? 'CORE UNSTABLE · REDUCE HEAT'
                : 'CORE STABLE';
    zone.element.classList.toggle('is-cold', isCold);
    zone.element.classList.toggle('is-hot', isHot);
    zone.element.classList.toggle('is-safe', !isCold && !isHot);
    zone.element.classList.toggle('core-approaching', (approachingLimit && !coreAtLimit) || heatLocked);
    zone.element.classList.toggle('core-at-limit', coreAtLimit);
    zone.element.classList.toggle('core-unstable', stabilityLow);
    if (zone.value.textContent !== String(zone.temperature)) zone.value.textContent = zone.temperature;
    if (zone.status.textContent !== status) zone.status.textContent = status;
    zone.marker.style.left = `${position}%`;
    const meterValue = String(zone.temperature);
    if (zone.meter.getAttribute('aria-valuenow') !== meterValue) zone.meter.setAttribute('aria-valuenow', meterValue);
    const meterDescription = `${zone.temperature} degrees Celsius; ${isCold ? 'below' : isHot ? 'above' : 'inside'} safe range ${zone.safeMin} to ${zone.safeMax} degrees`;
    if (zone.meter.getAttribute('aria-valuetext') !== meterDescription) zone.meter.setAttribute('aria-valuetext', meterDescription);
    const linkText = `NODE ${String(zone.index + 1).padStart(2, '0')} · ${zone.index === activeKilnIndex ? 'LIVE' : 'STANDBY'}`;
    if (zone.link.textContent !== linkText) zone.link.textContent = linkText;
    if (zone.coreValue.textContent !== String(roundedCoreTemperature)) zone.coreValue.textContent = roundedCoreTemperature;
    if (zone.stabilityValue.textContent !== String(roundedStability)) zone.stabilityValue.textContent = roundedStability;
    zone.stabilityFill.style.width = `${zone.stability}%`;
    const stabilityReading = String(roundedStability);
    if (zone.coreMeter.getAttribute('aria-valuenow') !== stabilityReading) zone.coreMeter.setAttribute('aria-valuenow', stabilityReading);
    const stabilityDescription = `${roundedStability} percent stable; core temperature ${roundedCoreTemperature} degrees Celsius`;
    if (zone.coreMeter.getAttribute('aria-valuetext') !== stabilityDescription) zone.coreMeter.setAttribute('aria-valuetext', stabilityDescription);
    if (zone.coreWarning.textContent !== warning) zone.coreWarning.textContent = warning;
    zone.coreWarning.classList.toggle('is-warning', approachingLimit && !coreAtLimit);
    zone.coreWarning.classList.toggle('is-critical', coreAtLimit || stabilityLow);
    for (const control of zone.element.querySelectorAll('.temperature-adjust')) {
        const nextTemperature = zone.temperature + Number(control.dataset.change);
        control.disabled = nextTemperature < zone.scaleMin || nextTemperature > zone.coreLimit;
        control.title = control.disabled && Number(control.dataset.change) > 0
            ? `Core heat limit: ${zone.coreLimit} degrees Celsius`
            : '';
    }
}

function updateCoreState(delta) {
    if (!delta) return;
    for (const zone of kilnZones) {
        zone.coreTemperature += (zone.temperature - zone.coreTemperature) * Math.min(delta * .72, 1);
        zone.coreTemperature = clamp(zone.coreTemperature, zone.scaleMin, zone.coreLimit);
        let stabilityRate = 1.8;
        if (zone.coreTemperature < zone.safeMin) {
            stabilityRate = -Math.min(4, (zone.safeMin - zone.coreTemperature) / 35);
        } else if (zone.coreTemperature > zone.safeMax) {
            stabilityRate = -Math.min(6, (zone.coreTemperature - zone.safeMax) / 30);
        }
        if (zone.coreTemperature >= zone.coreLimit - zone.warningMargin) stabilityRate -= 2;
        zone.stability = clamp(zone.stability + stabilityRate * delta, 0, 100);
        updateKilnDisplay(zone);
    }
}

function setActiveKiln(index) {
    activeKilnIndex = index;
    pyrometerNodes.forEach((node, nodeIndex) => {
        const selected = nodeIndex === index;
        node.button.classList.toggle('selected', selected);
        node.button.setAttribute('aria-pressed', String(selected));
    });
    kilnZones.forEach((zone) => {
        zone.element.classList.toggle('is-active', zone.index === index);
        updateKilnDisplay(zone);
    });
}

function updateMatchState() {
    const matched = pyrometerNodes[0].spectrumIndex === pyrometerNodes[1].spectrumIndex;
    for (const [index, node] of pyrometerNodes.entries()) {
        node.button.classList.toggle('matched', matched);
        node.button.classList.toggle('mismatched', !matched);
        const scheme = nodeSchemes[node.spectrumIndex];
        const matchLabel = matched ? 'match confirmed' : 'not matched';
        node.button.setAttribute('aria-label', `Node ${index + 1}, ${scheme.label} filaments, ${matchLabel}`);
    }
    nodeMessage.classList.toggle('is-matched', matched);
    nodeMessage.classList.toggle('is-mismatched', !matched);
    nodeMessage.textContent = matched
        ? 'MATCH CONFIRMED · HEARTH CALIBRATED'
        : 'MISMATCH · MATCH BOTH FILAMENT COLORS';
    return matched;
}

function resetNodeMatch() {
    for (const [index, node] of pyrometerNodes.entries()) {
        node.spectrumIndex = index;
        updateNodeDisplay(node);
    }
    kilnZones.forEach((zone) => {
        zone.temperature = Number(zone.element.dataset.start);
        zone.coreTemperature = zone.temperature;
        zone.stability = 100;
    });
    setActiveKiln(0);
    updateMatchState();
}

function cycleNode(node) {
    node.spectrumIndex = (node.spectrumIndex + 1) % nodeSchemes.length;
    recordAction();
    setActiveKiln(pyrometerNodes.indexOf(node));
    updateNodeDisplay(node);
    updateMatchState();
}

for (const node of pyrometerNodes) {
    updateNodeDisplay(node);
    node.button.addEventListener('click', () => cycleNode(node));
}
for (const zone of kilnZones) {
    for (const control of zone.element.querySelectorAll('.temperature-adjust')) {
        control.addEventListener('click', () => {
            if (control.disabled) return;
            setActiveKiln(zone.index);
            zone.temperature = clamp(zone.temperature + Number(control.dataset.change), zone.scaleMin, zone.coreLimit);
            recordAction();
            updateKilnDisplay(zone);
        });
    }
}
setActiveKiln(0);
updateMatchState();

function showScreen(name) {
    for (const [screenName, screen] of Object.entries(screens)) {
        screen.hidden = screenName !== name;
    }
    const heading = screens[name].querySelector('h1, h2');
    heading.focus?.({ preventScroll: true });
    gameActive = name === 'play';
    pressedDirections.clear();
    player.target = null;
    previousFrame = 0;
    if (gameActive) {
        actionCount = 0;
        actionCountDisplay.textContent = '0';
        gravityIndex = 0;
        gravityDirectionDisplay.textContent = gravityDirections[gravityIndex].label;
        resetNodeMatch();
        resetPlayerPosition();
        setPlayerState('idle');
        requestAnimationFrame(gameFrame);
    } else {
        drawBackground();
    }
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

function setPlayerState(state) {
    if (player.state === state) return;
    player.state = state;
    movementState.textContent = state === 'walking' ? 'WALK' : 'IDLE';
}

window.addEventListener('keydown', (event) => {
    if (!gameActive) return;
    const direction = directionsByKey[event.key.toLowerCase()];
    if (!direction) return;
    event.preventDefault();
    if (!pressedDirections.has(direction)) recordAction();
    pressedDirections.add(direction);
    player.target = null;
});

window.addEventListener('keyup', (event) => {
    const direction = directionsByKey[event.key.toLowerCase()];
    if (direction) pressedDirections.delete(direction);
});

window.addEventListener('blur', () => pressedDirections.clear());

document.getElementById('game-container').addEventListener('pointerdown', (event) => {
    if (!gameActive || !event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
    if (event.target.closest('button, a, .screen')) return;
    const bounds = canvas.getBoundingClientRect();
    const scale = getPlayerScale();
    const playerBounds = getPlayerBounds();
    player.target = {
        x: clamp(event.clientX - bounds.left, playerBounds.minX, playerBounds.maxX),
        y: clamp(event.clientY - bounds.top, playerBounds.minY, playerBounds.maxY)
    };
    recordAction();
    pressedDirections.clear();
});

function clamp(value, minimum, maximum) {
    return Math.max(minimum, Math.min(maximum, value));
}

function getPlayerScale() {
    return Math.max(.64, Math.min(1.05, Math.sqrt((canvas.clientWidth / 960) * (canvas.clientHeight / 640))));
}

function gameFrame(timestamp) {
    if (!gameActive) return;
    const delta = previousFrame ? Math.min((timestamp - previousFrame) / 1000, .04) : 0;
    previousFrame = timestamp;

    const gravity = gravityDirections[gravityIndex];
    const right = { x: gravity.y, y: -gravity.x };
    let inputX = Number(pressedDirections.has('right')) - Number(pressedDirections.has('left'));
    let inputY = Number(pressedDirections.has('down')) - Number(pressedDirections.has('up'));
    let moveX = right.x * inputX + gravity.x * inputY;
    let moveY = right.y * inputX + gravity.y * inputY;
    if (!moveX && !moveY && player.target) {
        moveX = player.target.x - player.x;
        moveY = player.target.y - player.y;
        const distance = Math.hypot(moveX, moveY);
        if (distance < 4) {
            player.target = null;
            moveX = 0;
            moveY = 0;
        } else {
            moveX /= distance;
            moveY /= distance;
        }
    }

    const isMoving = Boolean(moveX || moveY);
    if (isMoving) {
        const magnitude = Math.hypot(moveX, moveY);
        moveX /= magnitude;
        moveY /= magnitude;
        const acceleration = 1400 * getPlayerScale();
        player.velocityX += moveX * acceleration * delta;
        player.velocityY += moveY * acceleration * delta;
    }
    const speedLimit = 225 * getPlayerScale();
    const speed = Math.hypot(player.velocityX, player.velocityY);
    if (speed > speedLimit) {
        player.velocityX = player.velocityX / speed * speedLimit;
        player.velocityY = player.velocityY / speed * speedLimit;
    }
    const gravityAcceleration = 650 * getPlayerScale();
    player.velocityX += gravity.x * gravityAcceleration * delta;
    player.velocityY += gravity.y * gravityAcceleration * delta;
    if (!isMoving) {
        const damping = Math.exp(-4 * delta);
        player.velocityX *= damping;
        player.velocityY *= damping;
    }
    const currentSpeed = Math.hypot(player.velocityX, player.velocityY);
    if (currentSpeed > speedLimit) {
        player.velocityX = player.velocityX / currentSpeed * speedLimit;
        player.velocityY = player.velocityY / currentSpeed * speedLimit;
    }
    const bounds = getPlayerBounds();
    player.x += player.velocityX * delta;
    player.y += player.velocityY * delta;
    if (player.x < bounds.minX || player.x > bounds.maxX) {
        player.x = clamp(player.x, bounds.minX, bounds.maxX);
        player.velocityX = 0;
    }
    if (player.y < bounds.minY || player.y > bounds.maxY) {
        player.y = clamp(player.y, bounds.minY, bounds.maxY);
        player.velocityY = 0;
    }
    const tangentSpeed = right.x * player.velocityX + right.y * player.velocityY;
    if (Math.abs(tangentSpeed) > 1) player.facing = tangentSpeed < 0 ? -1 : 1;
    if (isMoving && Math.abs(tangentSpeed) > 8) {
        player.walkPhase += delta * 11;
    }
    setPlayerState(Math.hypot(player.velocityX, player.velocityY) > 5 ? 'walking' : 'idle');
    updateCoreState(delta);

    drawBackground();
    drawMoveTarget(timestamp);
    drawPlayer(timestamp);
    requestAnimationFrame(gameFrame);
}

function drawMoveTarget(timestamp) {
    if (!player.target) return;
    const pulse = 1 + Math.sin(timestamp * .008) * .12;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 170, 88, .76)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(player.target.x, player.target.y - 2, 11 * pulse, 0, Math.PI * 2);
    ctx.moveTo(player.target.x - 4, player.target.y - 2);
    ctx.lineTo(player.target.x + 4, player.target.y - 2);
    ctx.moveTo(player.target.x, player.target.y - 6);
    ctx.lineTo(player.target.x, player.target.y + 2);
    ctx.stroke();
    ctx.restore();
}

function drawPlayer(timestamp) {
    const scale = getPlayerScale();
    const walking = player.state === 'walking';
    const stride = walking ? Math.sin(player.walkPhase) * 6 : 0;
    const bob = walking ? Math.abs(Math.sin(player.walkPhase)) * 2 : Math.sin(timestamp * .002) * 1.2;

    ctx.save();
    const gravity = gravityDirections[gravityIndex];
    ctx.translate(player.x, player.y);
    ctx.rotate(Math.atan2(-gravity.x, gravity.y));
    ctx.translate(0, -bob * scale);
    ctx.scale(player.facing * scale, scale);

    ctx.fillStyle = 'rgba(0, 0, 0, .55)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 21, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#25292a';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(-7, -31);
    ctx.lineTo(-7 - stride, -10);
    ctx.moveTo(7, -31);
    ctx.lineTo(7 + stride, -10);
    ctx.stroke();
    ctx.strokeStyle = '#5d4535';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-7 - stride, -10);
    ctx.lineTo(-13 - stride, -5);
    ctx.moveTo(7 + stride, -10);
    ctx.lineTo(14 + stride, -5);
    ctx.stroke();

    ctx.fillStyle = '#485257';
    ctx.beginPath();
    ctx.moveTo(-16, -64); ctx.lineTo(15, -64); ctx.lineTo(19, -34);
    ctx.lineTo(12, -29); ctx.lineTo(-13, -29); ctx.lineTo(-19, -36); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9c784e';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-13, -48); ctx.lineTo(13, -48); ctx.stroke();

    ctx.fillStyle = '#874d30';
    ctx.beginPath();
    ctx.moveTo(-10, -49); ctx.lineTo(10, -49); ctx.lineTo(12, -31);
    ctx.lineTo(-12, -31); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c18b54';
    ctx.fillRect(-4, -47, 8, 3);

    ctx.strokeStyle = '#4b5050';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-15, -59); ctx.lineTo(-20 - stride, -42);
    ctx.moveTo(15, -59); ctx.lineTo(20 + stride, -42);
    ctx.stroke();
    ctx.fillStyle = '#bc895f';
    ctx.beginPath();
    ctx.arc(-20 - stride, -41, 5, 0, Math.PI * 2);
    ctx.arc(20 + stride, -41, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#c7926b';
    ctx.beginPath();
    ctx.arc(0, -76, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#302723';
    ctx.beginPath();
    ctx.arc(0, -80, 12, Math.PI, Math.PI * 2);
    ctx.lineTo(11, -74); ctx.lineTo(-11, -74); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#92918a';
    ctx.beginPath();
    ctx.moveTo(-15, -78); ctx.lineTo(-12, -91); ctx.lineTo(9, -91);
    ctx.lineTo(16, -78); ctx.lineTo(5, -81); ctx.lineTo(-7, -81); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d5a359';
    ctx.fillRect(-14, -79, 28, 3);
    ctx.fillStyle = '#332922';
    ctx.fillRect(4, -75, 2, 2);

    ctx.restore();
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
