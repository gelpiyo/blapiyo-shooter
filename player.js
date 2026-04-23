const Player = {
    x: 0,
    y: 0,
    width: 48,
    height: 48,
    speed: 5,
    speedMultiplier: 1,
    img: null,
    life: 5,
    maxLife: 5,
    invincible: false,
    invincibleTimer: 0,
    shotTimer: 0,
    shotInterval: 150, // ms
    
    // touch controls
    targetX: 0,
    targetY: 0,
    isDragging: false,
    
    init() {
        this.img = document.getElementById('img-player');
        this.x = 60; // Left side
        this.y = Game.canvas.height / 2;
        this.targetX = this.x;
        this.targetY = this.y;
        this.life = this.maxLife;
        this.powerLevel = 1;
        this.maxPowerLevel = 10;
        this.speedMultiplier = 1;
        this.invincible = false;
        this.invincibleTimer = 0;
        
        UI.updateLife(this.life, this.maxLife);
        
        this.setupControls();
    },
    
    setupControls() {
        const canvas = Game.canvas;
        
        const updateTarget = (clientX, clientY) => {
            const rect = canvas.getBoundingClientRect();
            const scaleX = canvas.width / rect.width;
            const scaleY = canvas.height / rect.height;
            this.targetX = (clientX - rect.left) * scaleX; 
            this.targetY = (clientY - rect.top) * scaleY - 30; 
        };

        canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (Game.state === 'playing') {
                this.isDragging = true;
                updateTarget(e.touches[0].clientX, e.touches[0].clientY);
            }
        }, {passive: false});
        
        canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            if (this.isDragging && Game.state === 'playing') {
                updateTarget(e.touches[0].clientX, e.touches[0].clientY);
            }
        }, {passive: false});
        
        canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            this.isDragging = false;
        }, {passive: false});
        
        canvas.addEventListener('mousedown', (e) => {
            if (Game.state === 'playing') {
                this.isDragging = true;
                updateTarget(e.clientX, e.clientY);
            }
        });
        canvas.addEventListener('mousemove', (e) => {
            if (this.isDragging && Game.state === 'playing') {
                updateTarget(e.clientX, e.clientY);
            }
        });
        canvas.addEventListener('mouseup', () => {
            this.isDragging = false;
        });
    },
    
    update(dt) {
        if (this.isDragging) {
            const dx = this.targetX - this.x;
            const dy = this.targetY - this.y;
            const currentSpeed = this.speed * this.speedMultiplier;
            const dist = Math.hypot(dx, dy);
            
            if (dist > currentSpeed) {
                this.x += (dx/dist) * currentSpeed * (dt / 16);
                this.y += (dy/dist) * currentSpeed * (dt / 16);
            } else {
                this.x = this.targetX;
                this.y = this.targetY;
            }
        }
        
        // Clamp to screen
        this.x = Math.max(this.width/2, Math.min(Game.canvas.width - this.width/2, this.x));
        this.y = Math.max(this.height/2, Math.min(Game.canvas.height - this.height/2, this.y));
        
        // Shooting
        if (Game.state === 'playing') {
            this.shotTimer += dt;
            // Faster shooting at higher levels
            let currentInterval = this.shotInterval;
            if (this.powerLevel >= 4) currentInterval *= 0.8;
            if (this.powerLevel >= 7) currentInterval *= 0.6;
            if (this.powerLevel >= 10) currentInterval *= 0.5;
            
            if (this.shotTimer >= currentInterval) {
                this.shoot();
                this.shotTimer = 0;
            }
        }
        
        // Invincibility
        if (this.invincibleTimer > 0) {
            this.invincibleTimer -= dt;
            if (this.invincibleTimer <= 0) {
                this.invincible = false;
            }
        }
    },
    
    shoot() {
        const baseSpeed = 15;
        let p = this.powerLevel;
        let color = p >= 8 ? '#ff00aa' : (p >= 5 ? '#ffaa00' : '#00ffcc');
        let dmg = p >= 9 ? 3 : (p >= 6 ? 2 : 1);
        let rad = p >= 8 ? 12 : 8;
        
        const addBullet = (vx, vy) => {
            Game.playerBullets.push({
                x: this.x + this.width/2,
                y: this.y,
                vx: vx,
                vy: vy,
                radius: rad,
                color: color,
                type: 'normal',
                damage: dmg
            });
        };
        
        // Level 1: Single
        if (p === 1) {
            addBullet(baseSpeed, 0);
        }
        // Level 2: Double straight
        else if (p === 2) {
            Game.playerBullets.push({ x: this.x + this.width/2, y: this.y - 10, vx: baseSpeed, vy: 0, radius: rad, color: color, type: 'normal', damage: dmg });
            Game.playerBullets.push({ x: this.x + this.width/2, y: this.y + 10, vx: baseSpeed, vy: 0, radius: rad, color: color, type: 'normal', damage: dmg });
        }
        // Level 3 & 4: 3-way spread
        else if (p === 3 || p === 4) {
            addBullet(baseSpeed, 0);
            addBullet(baseSpeed*0.9, -baseSpeed*0.3);
            addBullet(baseSpeed*0.9, baseSpeed*0.3);
        }
        // Level 5 & 6: 5-way spread
        else if (p === 5 || p === 6) {
            addBullet(baseSpeed, 0);
            addBullet(baseSpeed*0.9, -baseSpeed*0.2);
            addBullet(baseSpeed*0.9, baseSpeed*0.2);
            addBullet(baseSpeed*0.8, -baseSpeed*0.5);
            addBullet(baseSpeed*0.8, baseSpeed*0.5);
        }
        // Level 7 & 8: 5-way + backward
        else if (p === 7 || p === 8) {
            addBullet(baseSpeed, 0);
            addBullet(baseSpeed*0.9, -baseSpeed*0.2);
            addBullet(baseSpeed*0.9, baseSpeed*0.2);
            addBullet(baseSpeed*0.8, -baseSpeed*0.5);
            addBullet(baseSpeed*0.8, baseSpeed*0.5);
            Game.playerBullets.push({ x: this.x - this.width/2, y: this.y, vx: -baseSpeed, vy: 0, radius: rad, color: color, type: 'normal', damage: dmg }); // back
        }
        // Level 9 & 10: 7-way spread + 2 backward + max damage
        else {
            addBullet(baseSpeed, 0);
            addBullet(baseSpeed*0.9, -baseSpeed*0.2);
            addBullet(baseSpeed*0.9, baseSpeed*0.2);
            addBullet(baseSpeed*0.8, -baseSpeed*0.5);
            addBullet(baseSpeed*0.8, baseSpeed*0.5);
            addBullet(baseSpeed*0.6, -baseSpeed*0.8);
            addBullet(baseSpeed*0.6, baseSpeed*0.8);
            Game.playerBullets.push({ x: this.x - this.width/2, y: this.y - 10, vx: -baseSpeed, vy: -baseSpeed*0.2, radius: rad, color: color, type: 'normal', damage: dmg });
            Game.playerBullets.push({ x: this.x - this.width/2, y: this.y + 10, vx: -baseSpeed, vy: baseSpeed*0.2, radius: rad, color: color, type: 'normal', damage: dmg });
        }
        
        AudioSys.playShoot();
    },
    
    hit() {
        if (this.invincible) return;
        
        this.life--;
        // Power down a bit on hit
        if (this.powerLevel > 1) {
            this.powerLevel = Math.max(1, this.powerLevel - 2);
            UI.showDialog("SYSTEM DAMAGED. POWER LEVEL DROP.");
        } else {
            UI.showDialog("WARNING. AP CRITICAL.");
        }
        
        UI.updateLife(this.life, this.maxLife);
        UI.shakeScreen();
        AudioSys.playHit();
        
        this.invincible = true;
        this.invincibleTimer = 1000; // 1 second i-frames
        
        if (this.life <= 0) {
            Game.gameOver();
        }
    },
    
    draw(ctx) {
        if (this.invincible && Math.floor(Date.now() / 100) % 2 === 0) {
            ctx.globalAlpha = 0.5;
        }
        
        ctx.save();
        ctx.translate(this.x, this.y);
        
        // Draw Jet Engine Effect (Realistic)
        let jetLength = 20 + Math.random() * 15;
        if (this.isDragging && this.targetX > this.x) {
            jetLength += 20; // Longer when moving forward
        } else if (this.isDragging && this.targetX < this.x) {
            jetLength -= 10; // Shorter when moving backward
        }
        
        // Outer orange/red glow
        let jetGrad = ctx.createLinearGradient(-this.width/2, 0, -this.width/2 - jetLength, 0);
        jetGrad.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
        jetGrad.addColorStop(0.2, 'rgba(200, 240, 255, 0.9)');
        jetGrad.addColorStop(0.5, 'rgba(255, 100, 0, 0.7)');
        jetGrad.addColorStop(1, 'rgba(255, 0, 0, 0)');
        
        ctx.fillStyle = jetGrad;
        ctx.beginPath();
        ctx.moveTo(-this.width/2 + 8, -6);
        ctx.lineTo(-this.width/2 - jetLength, 0);
        ctx.lineTo(-this.width/2 + 8, 6);
        ctx.fill();
        
        // Inner blue/white core
        let coreLength = jetLength * 0.4;
        let coreGrad = ctx.createLinearGradient(-this.width/2, 0, -this.width/2 - coreLength, 0);
        coreGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        coreGrad.addColorStop(1, 'rgba(0, 200, 255, 0)');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.moveTo(-this.width/2 + 5, -3);
        ctx.lineTo(-this.width/2 - coreLength, 0);
        ctx.lineTo(-this.width/2 + 5, 3);
        ctx.fill();
        
        if (this.img && this.img.complete && this.img.naturalWidth > 0) {
            // Keep aspect ratio
            let aspect = this.img.naturalWidth / this.img.naturalHeight;
            let drawWidth = this.width;
            let drawHeight = this.height;
            if (aspect > 1) {
                drawHeight = this.width / aspect;
            } else {
                drawWidth = this.height * aspect;
            }
            ctx.drawImage(this.img, -drawWidth/2, -drawHeight/2, drawWidth, drawHeight);
        } else {
            ctx.fillStyle = '#ff0055';
            ctx.beginPath();
            ctx.arc(0, 0, this.width/2, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
        
        ctx.globalAlpha = 1.0;
        
        // Draw barrier if hato active
        if (this.invincible && this.invincibleTimer > 1000) {
            ctx.strokeStyle = 'rgba(0, 240, 255, 0.8)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.width, 0, Math.PI * 2);
            ctx.stroke();
            
            // Hexagon pattern for AC style barrier
            ctx.beginPath();
            for(let i=0; i<6; i++) {
                ctx.lineTo(this.x + Math.cos(i*Math.PI/3)*this.width*1.2, this.y + Math.sin(i*Math.PI/3)*this.width*1.2);
            }
            ctx.closePath();
            ctx.stroke();
        }
    }
};
