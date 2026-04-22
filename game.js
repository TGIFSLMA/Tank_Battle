// Tank Battle Game
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const gameOverElement = document.getElementById('gameOver');
const restartBtn = document.getElementById('restartBtn');

// Game variables
let score = 0;
let gameOver = false;
let playerTank = {
    x: 400,
    y: 300,
    width: 40,
    height: 40,
    speed: 5,
    direction: 0, // radians
    color: '#0f0',
    cooldown: 0,
    cooldownMax: 20
};
let bullets = [];
let enemies = [];
let enemySpawnTimer = 0;
let enemySpawnInterval = 100; // frames

// Key states
const keys = {};

// Event listeners
window.addEventListener('keydown', (e) => {
    keys[e.key.toLowerCase()] = true;
    if (e.key === ' ' && !gameOver) {
        shoot();
    }
});
window.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
});

restartBtn.addEventListener('click', restartGame);

// Initialize game
init();

function init() {
    score = 0;
    gameOver = false;
    bullets = [];
    enemies = [];
    enemySpawnTimer = 0;
    playerTank.x = 400;
    playerTank.y = 300;
    playerTank.direction = 0;
    gameOverElement.style.display = 'none';
    updateScore();
    requestAnimationFrame(gameLoop);
}

function restartGame() {
    init();
}

function gameLoop() {
    if (gameOver) {
        gameOverElement.style.display = 'block';
        return;
    }

    update();
    render();

    requestAnimationFrame(gameLoop);
}

function update() {
    // Update player tank
    let dx = 0, dy = 0;
    if (keys['w']) dy -= 1;
    if (keys['s']) dy += 1;
    if (keys['a']) dx -= 1;
    if (keys['d']) dx += 1;

    // Normalize diagonal movement
    if (dx !== 0 && dy !== 0) {
        dx *= 0.7071;
        dy *= 0.7071;
    }

    playerTank.x += dx * playerTank.speed;
    playerTank.y += dy * playerTank.speed;

    // Keep tank inside canvas
    playerTank.x = Math.max(playerTank.width/2, Math.min(canvas.width - playerTank.width/2, playerTank.x));
    playerTank.y = Math.max(playerTank.height/2, Math.min(canvas.height - playerTank.height/2, playerTank.y));

    // Update direction towards mouse
    updateTankDirection();

    // Update cooldown
    if (playerTank.cooldown > 0) playerTank.cooldown--;

    // Update bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
        const bullet = bullets[i];
        bullet.x += bullet.vx;
        bullet.y += bullet.vy;

        // Remove if out of bounds
        if (bullet.x < 0 || bullet.x > canvas.width || bullet.y < 0 || bullet.y > canvas.height) {
            bullets.splice(i, 1);
            continue;
        }

        // Check collision with enemies
        for (let j = enemies.length - 1; j >= 0; j--) {
            const enemy = enemies[j];
            if (circleRectCollision(bullet.x, bullet.y, bullet.radius, enemy.x, enemy.y, enemy.width, enemy.height)) {
                // Hit enemy
                enemies.splice(j, 1);
                bullets.splice(i, 1);
                score += 100;
                updateScore();
                break;
            }
        }
    }

    // Spawn enemies
    enemySpawnTimer++;
    if (enemySpawnTimer >= enemySpawnInterval) {
        spawnEnemy();
        enemySpawnTimer = 0;
        // Gradually increase spawn rate
        enemySpawnInterval = Math.max(30, enemySpawnInterval - 1);
    }

    // Update enemies
    for (let i = enemies.length - 1; i >= 0; i--) {
        const enemy = enemies[i];

        // Move towards player
        const angle = Math.atan2(playerTank.y - enemy.y, playerTank.x - enemy.x);
        enemy.x += Math.cos(angle) * enemy.speed;
        enemy.y += Math.sin(angle) * enemy.speed;
        enemy.direction = angle;

        // Check collision with player
        if (rectRectCollision(
            playerTank.x - playerTank.width/2, playerTank.y - playerTank.height/2, playerTank.width, playerTank.height,
            enemy.x - enemy.width/2, enemy.y - enemy.height/2, enemy.width, enemy.height
        )) {
            gameOver = true;
        }
    }
}

function updateTankDirection() {
    // Calculate direction towards mouse
    const rect = canvas.getBoundingClientRect();
    const mouseX = window.event ? window.event.clientX - rect.left : canvas.width/2;
    const mouseY = window.event ? window.event.clientY - rect.top : canvas.height/2;
    playerTank.direction = Math.atan2(mouseY - playerTank.y, mouseX - playerTank.x);
}

function shoot() {
    if (playerTank.cooldown > 0) return;

    const bulletSpeed = 10;
    const bullet = {
        x: playerTank.x + Math.cos(playerTank.direction) * 25,
        y: playerTank.y + Math.sin(playerTank.direction) * 25,
        vx: Math.cos(playerTank.direction) * bulletSpeed,
        vy: Math.sin(playerTank.direction) * bulletSpeed,
        radius: 5,
        color: '#ff0'
    };
    bullets.push(bullet);
    playerTank.cooldown = playerTank.cooldownMax;
}

function spawnEnemy() {
    const side = Math.floor(Math.random() * 4); // 0: top, 1: right, 2: bottom, 3: left
    let x, y;
    switch (side) {
        case 0: // top
            x = Math.random() * canvas.width;
            y = -20;
            break;
        case 1: // right
            x = canvas.width + 20;
            y = Math.random() * canvas.height;
            break;
        case 2: // bottom
            x = Math.random() * canvas.width;
            y = canvas.height + 20;
            break;
        case 3: // left
            x = -20;
            y = Math.random() * canvas.height;
            break;
    }

    enemies.push({
        x: x,
        y: y,
        width: 40,
        height: 40,
        speed: 1 + Math.random() * 1.5,
        direction: 0,
        color: '#f00'
    });
}

function render() {
    // Clear canvas
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw player tank
    drawTank(playerTank.x, playerTank.y, playerTank.direction, playerTank.color);

    // Draw bullets
    for (const bullet of bullets) {
        ctx.fillStyle = bullet.color;
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
        ctx.fill();
    }

    // Draw enemies
    for (const enemy of enemies) {
        drawTank(enemy.x, enemy.y, enemy.direction, enemy.color);
    }
}

function drawTank(x, y, direction, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(direction);

    // Tank body
    ctx.fillStyle = color;
    ctx.fillRect(-20, -20, 40, 40);

    // Tank turret
    ctx.fillStyle = '#888';
    ctx.fillRect(-5, -25, 10, 50);

    // Tank barrel
    ctx.fillStyle = '#555';
    ctx.fillRect(0, -3, 30, 6);

    ctx.restore();
}

function updateScore() {
    scoreElement.textContent = `Score: ${score}`;
}

// Collision detection functions
function circleRectCollision(cx, cy, radius, rx, ry, rw, rh) {
    // Find closest point on rectangle to circle
    const closestX = Math.max(rx, Math.min(cx, rx + rw));
    const closestY = Math.max(ry, Math.min(cy, ry + rh));

    // Calculate distance
    const distanceX = cx - closestX;
    const distanceY = cy - closestY;
    const distanceSquared = distanceX * distanceX + distanceY * distanceY;

    return distanceSquared < radius * radius;
}

function rectRectCollision(x1, y1, w1, h1, x2, y2, w2, h2) {
    return x1 < x2 + w2 && x1 + w1 > x2 && y1 < y2 + h2 && y1 + h1 > y2;
}

// Mouse movement tracking for tank direction
canvas.addEventListener('mousemove', (e) => {
    updateTankDirection();
});

// Start game loop
requestAnimationFrame(gameLoop);