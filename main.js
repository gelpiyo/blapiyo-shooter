const Game = {
    canvas: null,
    ctx: null,
    state: 'start', // start, playing, gameover, clear
    score: 0,
    lastTime: 0,
    
    playerBullets: [],
    enemyBullets: [],
    enemies: [],
    obstacles: [],
    particles: [],
    powerups: [],
    
    stageTimer: 0,
    spawnTimer: 0,
    obstacleTimer: 0,
    bgY: 0,
    
    init() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        
        this.resize();
        window.addEventListener('resize', () => this.resize());
        
        UI.init();
        EnemyManager.init();
        
        document.getElementById('start-btn').addEventListener('click', () => {
            AudioSys.init(); // Must be initiated on user gesture
            this.start();
        });
        document.getElementById('restart-btn').addEventListener('click', () => this.start());
        document.getElementById('next-btn').addEventListener('click', () => this.start());
        
        UI.showStartScreen();
        requestAnimationFrame((t) => this.loop(t));
    },
    
    resize() {
        const container = document.getElementById('play-area');
        this.canvas.width = container.clientWidth;
        this.canvas.height = container.clientHeight;
    },
    
    start() {
        this.state = 'starting'; // Wait for cut-in
        this.score = 0;
        this.stageTimer = 0;
        this.spawnTimer = 0;
        this.obstacleTimer = 0;
        
        this.playerBullets = [];
        this.enemyBullets = [];
        this.enemies = [];
        this.obstacles = [];
        this.particles = [];
        this.powerups = [];
        
        UI.hideScreens();
        UI.updateScore(this.score);
        
        Player.init();
        Item.init();
        
        UI.triggerCutin('player', 'いくぜっ！！');
        AudioSys.playBGM();
        UI.showDialog("出撃っぴよ！");
        
        setTimeout(() => {
            if(this.state === 'starting') {
                this.state = 'playing';
            }
        }, 2500);
    },
    
    gameOver() {
        this.state = 'gameover';
        AudioSys.stopBGM();
        UI.showGameOver(this.score);
        UI.showDialog("やられたっぴよ...");
    },
    
    clear() {
        this.state = 'clear';
        AudioSys.stopBGM();
        // Give score bonus for remaining life
        this.score += Player.life * 1000;
        UI.updateScore(this.score);
        UI.showClear(this.score);
        UI.showDialog("大勝利だっぴよ！！");
    },
    
    update(dt) {
        if (this.state === 'starting') {
            Player.update(dt); // let player move
        }
        if (this.state !== 'playing') return;
        
        this.stageTimer += dt;
        
        Player.update(dt);
        EnemyManager.update(dt);
        
        // Spawn Obstacles
        this.obstacleTimer += dt;
        if (this.obstacleTimer > 2500) {
            this.obstacleTimer = 0;
            if (Math.random() > 0.3) {
                let isTop = Math.random() > 0.5;
                let width = Math.random() * 60 + 40;
                let height = Math.random() * 100 + 40;
                this.obstacles.push({
                    x: this.canvas.width + 50,
                    y: isTop ? height/2 : this.canvas.height - height/2,
                    width: width,
                    height: height,
                    vx: -1.5
                });
            }
        }
        
        // Spawn Powerups randomly
        if (!this.pSpawnTimer) this.pSpawnTimer = 0;
        this.pSpawnTimer += dt;
        if (this.pSpawnTimer > 6000) {
            this.pSpawnTimer = 0;
            this.powerups.push({
                x: this.canvas.width + 50,
                y: Math.random() * (this.canvas.height - 40) + 20,
                vx: -1.5,
                radius: 12,
                type: 'P'
            });
        }
        
        // update obstacles
        for (let i = this.obstacles.length - 1; i >= 0; i--) {
            let o = this.obstacles[i];
            o.x += o.vx;
            if (o.x < -100) this.obstacles.splice(i, 1);
        }
        
        // Spawn Logic (Simple timeline)
        if (this.stageTimer < 30000) { // First 30s: normal enemies
            this.spawnTimer += dt;
            if (this.spawnTimer > 1500) {
                this.spawnTimer = 0;
                EnemyManager.spawnNormal(Math.random() * (this.canvas.width - 40) + 20);
            }
        } else if (this.stageTimer > 30000 && this.stageTimer < 31000 && this.enemies.length === 0) {
            // Midboss at 30s when screen is clear
            EnemyManager.spawnMidBoss();
            this.stageTimer = 31000; // Skip to wait for midboss death
        } else if (this.stageTimer > 31000 && this.stageTimer < 60000 && !this.enemies.find(e => e.type === 'midboss')) {
            // After midboss, more normal enemies
            this.spawnTimer += dt;
            if (this.spawnTimer > 1000) {
                this.spawnTimer = 0;
                EnemyManager.spawnNormal(Math.random() * (this.canvas.width - 40) + 20);
            }
            if (this.stageTimer > 45000 && this.stageTimer < 45100) {
                this.stageTimer = 60000; // Skip to boss
            }
        } else if (this.stageTimer >= 60000 && this.enemies.length === 0 && !this.enemies.find(e => e.type === 'boss')) {
            // Boss
            EnemyManager.spawnBoss();
            this.stageTimer = 61000;
        }
        
        // Bullets update
        for (let i = this.playerBullets.length - 1; i >= 0; i--) {
            let b = this.playerBullets[i];
            b.x += b.vx;
            b.y += b.vy;
            if (b.x > this.canvas.width + 50 || b.y > this.canvas.height + 50 || b.y < -50) this.playerBullets.splice(i, 1);
        }
        
        for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
            let b = this.enemyBullets[i];
            b.x += b.vx;
            b.y += b.vy;
            if (b.x < -50 || b.y < -50 || b.y > this.canvas.height + 50) {
                this.enemyBullets.splice(i, 1);
            }
        }
        
        // Powerups update
        for (let i = this.powerups.length - 1; i >= 0; i--) {
            let p = this.powerups[i];
            p.x += p.vx;
            if (p.x < -50) this.powerups.splice(i, 1);
        }
        
        // Particles update
        for (let i = this.particles.length - 1; i >= 0; i--) {
            let p = this.particles[i];
            p.life -= dt / 1000;
            if (p.type === 'explosion_wave') {
                p.radius += (p.maxRadius - p.radius) * 0.1;
            }
            if (p.life <= 0) this.particles.splice(i, 1);
        }
        
        this.checkCollisions();
    },
    
    checkCollisions() {
        // Player bullets vs Enemies
        for (let i = this.playerBullets.length - 1; i >= 0; i--) {
            let b = this.playerBullets[i];
            for (let j = this.enemies.length - 1; j >= 0; j--) {
                let e = this.enemies[j];
                
                let testX = b.x;
                let testY = b.y;
                if (b.x < e.x - e.width/2) testX = e.x - e.width/2;
                else if (b.x > e.x + e.width/2) testX = e.x + e.width/2;
                if (b.y < e.y - e.height/2) testY = e.y - e.height/2;
                else if (b.y > e.y + e.height/2) testY = e.y + e.height/2;
                
                let distX = b.x - testX;
                let distY = b.y - testY;
                let distance = Math.sqrt((distX*distX) + (distY*distY));
                
                if (distance <= b.radius) {
                    e.hp -= b.damage;
                    this.playerBullets.splice(i, 1);
                    
                    this.particles.push({
                        x: b.x, y: b.y, life: 0.2, type: 'spark', radius: 10, vx: -5, vy: (Math.random()-0.5)*5
                    });
                    
                    if (e.hp <= 0) {
                        this.score += (e.type === 'drone' ? 100 : (e.type === 'midboss' ? 1000 : 5000));
                        UI.updateScore(this.score);
                        AudioSys.playExplosion();
                        
                        this.particles.push({
                            x: e.x, y: e.y, life: 0.6, type: 'explosion_fire', radius: e.width, color: '#ff5500'
                        });
                        this.particles.push({
                            x: e.x, y: e.y, life: 1.0, type: 'explosion_smoke', radius: e.width * 1.5, color: '#333333'
                        });
                        for(let s=0; s<5; s++) {
                            this.particles.push({
                                x: e.x, y: e.y, life: 0.5, type: 'debris', vx: (Math.random()-0.5)*10, vy: (Math.random()-0.5)*10
                            });
                        }
                        
                        // Item Drop Logic
                        let dropPChance = e.type === 'midboss' ? 1.0 : 0.2;
                        let dropSpecialChance = e.type === 'midboss' ? 1.0 : 0.1;
                        
                        if (Math.random() < dropPChance) {
                            this.powerups.push({
                                x: e.x, y: e.y, vx: -1.5, radius: 12, type: 'P'
                            });
                        }
                        if (Math.random() < dropSpecialChance) {
                            const items = ['dokan', 'proto', 'gold', 'hato'];
                            let pType = items[Math.floor(Math.random() * items.length)];
                            this.powerups.push({
                                x: e.x + 20, y: e.y, vx: -1.5, radius: 12, type: pType
                            });
                        }
                        
                        if (e.type === 'boss') {
                            this.clear();
                        }
                        
                        this.enemies.splice(j, 1);
                    }
                    break;
                }
            }
        }
        
        // Player vs Powerups
        for (let i = this.powerups.length - 1; i >= 0; i--) {
            let p = this.powerups[i];
            let dx = p.x - Player.x;
            let dy = p.y - Player.y;
            let dist = Math.hypot(dx, dy);
            if (dist < p.radius + Player.width/2) {
                this.powerups.splice(i, 1);
                
                if (p.type === 'P' || !p.type) {
                    if (Player.powerLevel < Player.maxPowerLevel) {
                        Player.powerLevel++;
                        UI.showDialog(`POWER LEVEL INCREASED: LV.${Player.powerLevel}`);
                    } else {
                        this.score += 500;
                        UI.updateScore(this.score);
                    }
                } else {
                    Item.add(p.type);
                    UI.showDialog(`ITEM OBTAINED: ${p.type.toUpperCase()}`);
                }
                AudioSys.playItemUse();
            }
        }
        
        // Enemy bullets vs Player
        if (!Player.invincible) {
            for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
                let b = this.enemyBullets[i];
                let dx = b.x - Player.x;
                let dy = b.y - Player.y;
                let dist = Math.hypot(dx, dy);
                
                // Actual collision hitbox is very small (radius/2) for easier dodging
                if (dist < (b.radius * 0.5) + Player.width/4) { 
                    this.enemyBullets.splice(i, 1);
                    Player.hit();
                    break;
                }
            }
            
            for (let j = this.enemies.length - 1; j >= 0; j--) {
                let e = this.enemies[j];
                let dx = e.x - Player.x;
                let dy = e.y - Player.y;
                let dist = Math.hypot(dx, dy);
                if (dist < e.width/2 + Player.width/4) {
                    Player.hit();
                    break;
                }
            }
            
            // Player vs Obstacles
            for (let k = 0; k < this.obstacles.length; k++) {
                let o = this.obstacles[k];
                let testX = Player.x;
                let testY = Player.y;
                if (Player.x < o.x - o.width/2) testX = o.x - o.width/2;
                else if (Player.x > o.x + o.width/2) testX = o.x + o.width/2;
                if (Player.y < o.y - o.height/2) testY = o.y - o.height/2;
                else if (Player.y > o.y + o.height/2) testY = o.y + o.height/2;
                
                let distX = Player.x - testX;
                let distY = Player.y - testY;
                let distance = Math.sqrt((distX*distX) + (distY*distY));
                if (distance <= Player.width/4) {
                    Player.hit();
                    break;
                }
            }
        }
        
        // Player bullets vs Obstacles
        for (let i = this.playerBullets.length - 1; i >= 0; i--) {
            let b = this.playerBullets[i];
            for (let k = 0; k < this.obstacles.length; k++) {
                let o = this.obstacles[k];
                if (b.x > o.x - o.width/2 && b.x < o.x + o.width/2 && b.y > o.y - o.height/2 && b.y < o.y + o.height/2) {
                    this.playerBullets.splice(i, 1);
                    this.particles.push({
                        x: b.x, y: b.y, life: 0.2, type: 'spark', radius: 5, vx: -5, vy: (Math.random()-0.5)*5
                    });
                    break;
                }
            }
        }
    },
    
    bgX: 0,
    
    draw() {
        // Clear with deep space gradient
        let bgGrad = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
        bgGrad.addColorStop(0, '#020208');
        bgGrad.addColorStop(0.5, '#050a1f');
        bgGrad.addColorStop(1, '#020205');
        this.ctx.fillStyle = bgGrad;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Scroll logic
        this.bgX = (this.bgX - 1) % this.canvas.width;
        if (this.bgX > 0) this.bgX -= this.canvas.width;
        
        // Nebula clouds
        this.ctx.globalCompositeOperation = 'screen';
        for(let i=0; i<3; i++) {
            let nx = ((i * 400) + this.bgX * 0.2) % (this.canvas.width + 400) - 200;
            let ny = (i * 200) % this.canvas.height;
            let nGrad = this.ctx.createRadialGradient(nx, ny, 0, nx, ny, 250);
            nGrad.addColorStop(0, i%2===0 ? 'rgba(128, 0, 255, 0.15)' : 'rgba(0, 150, 255, 0.15)');
            nGrad.addColorStop(1, 'rgba(0,0,0,0)');
            this.ctx.fillStyle = nGrad;
            this.ctx.beginPath();
            this.ctx.arc(nx, ny, 250, 0, Math.PI*2);
            this.ctx.fill();
        }
        this.ctx.globalCompositeOperation = 'source-over';
        
        // Parallax Stars
        for(let i=0; i<100; i++) {
            let layer = (i % 3) + 1; // 1, 2, 3
            let speed = layer * 0.5;
            let startX = (i * 137) % this.canvas.width;
            let x = (startX + this.bgX * speed) % this.canvas.width;
            if (x < 0) x += this.canvas.width;
            let y = (i * 97) % this.canvas.height;
            
            let size = layer;
            // Shimmer effect using time and star index
            let shimmer = Math.sin(Date.now() / 200 + i) * 0.3 + 0.7;
            this.ctx.globalAlpha = shimmer;
            
            // Star colors
            if (i % 4 === 0) this.ctx.fillStyle = '#ffddaa'; // orange/red dwarf
            else if (i % 3 === 0) this.ctx.fillStyle = '#aaddff'; // blue giant
            else this.ctx.fillStyle = '#ffffff'; // white star
            
            this.ctx.shadowBlur = size * 2;
            this.ctx.shadowColor = this.ctx.fillStyle;
            
            this.ctx.beginPath();
            this.ctx.arc(x, y, size/2, 0, Math.PI*2);
            this.ctx.fill();
        }
        this.ctx.shadowBlur = 0;
        this.ctx.globalAlpha = 1.0;
        
        // Particles (under)
        this.particles.forEach(p => {
            if (p.type === 'aura') {
                this.ctx.fillStyle = p.color;
                this.ctx.beginPath();
                this.ctx.arc(p.x, p.y, Player.width * 1.5 * (Math.random() * 0.2 + 0.9), 0, Math.PI * 2);
                this.ctx.fill();
            }
        });
        
        // Obstacles (3D bevel effect and realistic metallic texture)
        this.obstacles.forEach(o => {
            // Base gradient
            let grad = this.ctx.createLinearGradient(o.x - o.width/2, o.y - o.height/2, o.x + o.width/2, o.y + o.height/2);
            grad.addColorStop(0, '#4a5568');
            grad.addColorStop(0.5, '#2d3748');
            grad.addColorStop(1, '#1a202c');
            this.ctx.fillStyle = grad;
            this.ctx.fillRect(o.x - o.width/2, o.y - o.height/2, o.width, o.height);
            
            // Texture overlay (grille pattern)
            this.ctx.save();
            this.ctx.beginPath();
            this.ctx.rect(o.x - o.width/2, o.y - o.height/2, o.width, o.height);
            this.ctx.clip();
            for (let i = o.y - o.height/2; i < o.y + o.height/2; i += 8) {
                this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
                this.ctx.fillRect(o.x - o.width/2, i, o.width, 2);
            }
            this.ctx.restore();
            
            // Highlights for 3D effect
            this.ctx.strokeStyle = '#a0aec0';
            this.ctx.lineWidth = 2;
            this.ctx.beginPath();
            this.ctx.moveTo(o.x - o.width/2, o.y + o.height/2);
            this.ctx.lineTo(o.x - o.width/2, o.y - o.height/2);
            this.ctx.lineTo(o.x + o.width/2, o.y - o.height/2);
            this.ctx.stroke();
            
            this.ctx.strokeStyle = '#000000';
            this.ctx.beginPath();
            this.ctx.moveTo(o.x - o.width/2, o.y + o.height/2);
            this.ctx.lineTo(o.x + o.width/2, o.y + o.height/2);
            this.ctx.lineTo(o.x + o.width/2, o.y - o.height/2);
            this.ctx.stroke();
            
            // Inner shadow / glow
            this.ctx.shadowBlur = 10;
            this.ctx.shadowColor = 'rgba(0, 240, 255, 0.2)';
            this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.3)';
            this.ctx.strokeRect(o.x - o.width/2 + 2, o.y - o.height/2 + 2, o.width - 4, o.height - 4);
            this.ctx.shadowBlur = 0;
        });
        
        // Entities
        EnemyManager.draw(this.ctx);
        if (this.state === 'playing' || this.state === 'starting' || this.state === 'clear') {
            Player.draw(this.ctx);
        }
        
        // Powerups
        this.powerups.forEach(p => {
            let color = (p.type === 'P' || !p.type) ? '#00f0ff' : '#ff00aa';
            this.ctx.fillStyle = color;
            this.ctx.shadowBlur = 10;
            this.ctx.shadowColor = color;
            this.ctx.fillRect(p.x - p.radius, p.y - p.radius, p.radius*2, p.radius*2);
            this.ctx.fillStyle = '#000';
            this.ctx.shadowBlur = 0;
            this.ctx.font = 'bold 14px monospace';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            let label = 'P';
            if (p.type === 'dokan') label = 'D';
            if (p.type === 'proto') label = 'Pr';
            if (p.type === 'gold') label = 'G';
            if (p.type === 'hato') label = 'H';
            this.ctx.fillText(label, p.x, p.y);
        });
        
        // Bullets (Laser style - 3D Volume)
        this.playerBullets.forEach(b => {
            if (b.type === 'coin') {
                let bGrad = this.ctx.createRadialGradient(b.x - b.radius*0.3, b.y - b.radius*0.3, 0, b.x, b.y, b.radius);
                bGrad.addColorStop(0, '#ffffff');
                bGrad.addColorStop(0.3, b.color);
                bGrad.addColorStop(1, '#000000');
                this.ctx.fillStyle = bGrad;
                this.ctx.beginPath();
                this.ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
                this.ctx.fill();
            } else {
                // Horizontal laser beam with 3D gradient
                let lGrad = this.ctx.createLinearGradient(b.x, b.y - b.radius/2, b.x, b.y + b.radius/2);
                lGrad.addColorStop(0, 'rgba(255,255,255,0.8)');
                lGrad.addColorStop(0.5, b.color);
                lGrad.addColorStop(1, 'rgba(0,0,0,0.5)');
                
                this.ctx.shadowBlur = 10;
                this.ctx.shadowColor = b.color;
                this.ctx.fillStyle = lGrad;
                // Draw rounded rect for bullet
                this.ctx.beginPath();
                this.ctx.roundRect(b.x - b.radius*2, b.y - b.radius/2, b.radius*4, b.radius, b.radius/2);
                this.ctx.fill();
                this.ctx.shadowBlur = 0;
                
                // Core bright line
                this.ctx.fillStyle = '#ffffff';
                this.ctx.fillRect(b.x - b.radius*1.5, b.y - b.radius/4, b.radius*3, b.radius/2);
            }
        });
        
        this.enemyBullets.forEach(b => {
            this.ctx.shadowBlur = 15;
            this.ctx.shadowColor = b.color;
            let eGrad = this.ctx.createRadialGradient(b.x - b.radius*0.3, b.y - b.radius*0.3, 0, b.x, b.y, b.radius);
            eGrad.addColorStop(0, '#ffffff');
            eGrad.addColorStop(0.4, b.color);
            eGrad.addColorStop(1, '#550000'); // dark edge for volume
            
            this.ctx.fillStyle = eGrad;
            this.ctx.beginPath();
            this.ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.shadowBlur = 0;
        });
        
        // Particles (over - Realistic Explosions & Sparks)
        this.particles.forEach(p => {
            if (p.type === 'explosion_wave') {
                this.ctx.strokeStyle = p.color;
                this.ctx.lineWidth = 10 * p.life;
                this.ctx.beginPath();
                this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                this.ctx.stroke();
            } else if (p.type === 'explosion_fire') {
                this.ctx.globalCompositeOperation = 'lighter';
                let grad = this.ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius * (1 - p.life + 1.0));
                grad.addColorStop(0, '#ffffff');
                grad.addColorStop(0.2, '#ffff00');
                grad.addColorStop(0.5, p.color);
                grad.addColorStop(1, 'rgba(0,0,0,0)');
                this.ctx.fillStyle = grad;
                this.ctx.beginPath();
                this.ctx.arc(p.x, p.y, p.radius * (1 - p.life + 1.0), 0, Math.PI * 2);
                this.ctx.fill();
                this.ctx.globalCompositeOperation = 'source-over';
            } else if (p.type === 'explosion_smoke') {
                this.ctx.globalAlpha = p.life * 0.8;
                this.ctx.fillStyle = p.color;
                this.ctx.beginPath();
                this.ctx.arc(p.x, p.y, p.radius * (2.0 - p.life), 0, Math.PI * 2);
                this.ctx.fill();
                this.ctx.globalAlpha = 1.0;
            } else if (p.type === 'spark' || p.type === 'debris') {
                if (p.vx) { p.x += p.vx; p.y += p.vy; }
                this.ctx.strokeStyle = p.type === 'spark' ? '#ffffaa' : '#ffaa00';
                this.ctx.lineWidth = 2 * p.life;
                this.ctx.beginPath();
                this.ctx.moveTo(p.x, p.y);
                this.ctx.lineTo(p.x - (p.vx || -5), p.y - (p.vy || 0));
                this.ctx.stroke();
            }
        });
    },
    
    loop(timestamp) {
        let dt = timestamp - this.lastTime;
        this.lastTime = timestamp;
        if (dt > 100) dt = 16; // limit dt on lag/tab switch
        
        this.update(dt);
        this.draw();
        
        requestAnimationFrame((t) => this.loop(t));
    }
};

window.onload = () => {
    Game.init();
};
