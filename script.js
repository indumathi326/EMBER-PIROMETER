const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

function resizeCanvas() {
    // Maintain 3:2 aspect ratio
    const container = document.getElementById('game-container');
    let width = container.clientWidth * 0.9;
    let height = width * 2 / 3;
    if (height > container.clientHeight * 0.9) {
        height = container.clientHeight * 0.9;
        width = height * 3 / 2;
    }
    canvas.width = width;
    canvas.height = height;
    drawBackground();
}

function drawBackground() {
    // Draw dark bellows room background
    ctx.fillStyle = '#232323';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle vignette effect
    const grad = ctx.createRadialGradient(
        canvas.width / 2, canvas.height / 2, Math.min(canvas.width, canvas.height) / 2.5,
        canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height) / 1.1
    );
    grad.addColorStop(0, 'rgba(30,30,30,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.85)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Simple bellows silhouette (centered)
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height * 0.65);
    ctx.scale(canvas.width / 900, canvas.height / 600);
    ctx.beginPath();
    ctx.moveTo(-120, 0);
    ctx.lineTo(0, -120);
    ctx.lineTo(120, 0);
    ctx.lineTo(0, 60);
    ctx.closePath();
    ctx.fillStyle = '#444';
    ctx.shadowColor = '#111';
    ctx.shadowBlur = 24;
    ctx.fill();
    ctx.restore();

    // Floor shadow
    ctx.save();
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.ellipse(canvas.width / 2, canvas.height * 0.85, 140 * (canvas.width / 900), 32 * (canvas.height / 600), 0, 0, 2 * Math.PI);
    ctx.fillStyle = '#000';
    ctx.fill();
    ctx.restore();
}

window.addEventListener('resize', resizeCanvas);
window.addEventListener('DOMContentLoaded', resizeCanvas);
