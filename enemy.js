const EnemyManager = {
    imgNormal: null,
    imgMidBoss: null,
    imgBoss: null,
    
    init() {
        this.imgBoss = document.getElementById('img-boss');
        this.imgDrone = document.getElementById('img-enemy-drone');
        this.imgWeaver = document.getElementById('img-enemy-weaver');
        this.imgHeavy = document.getElementById('img-enemy-heavy');
    },
    
    spawnNormal(y) {
        // Randomly choose enemy type
        const rand = Math.random();
        let type = 'drone';
        let img = this.imgDrone;
        let hp = 1;
        let width = 30;
        let height = 30;
        
        if (rand > 0.8) {
            type = 'heavy';
            img = this.imgHeavy;
            hp = 5;
            width = 50;
            height = 50;
        } else if (rand > 0.4) {
            type = 'weaver';
            img = this.imgWeaver;
            hp = 2;
            width = 40;
            height = 40;
        }
        
        Game.enemies.push({
            x: Game.canvas.width + 40,
            y: y,
            width: width,
            height: height,
            hp: hp,
            type: type,
            vx: -3,
            vy: 0,
            img: img,
            shotTimer: 0,
            startY: y,
            timer: 0
        });
    },
    
    spawnMidBoss() {
        Game.enemies.push({
            x: Game.canvas.width + 50,
            y: Game.canvas.height / 2,
            width: 80,
            height: 80,
            hp: 30,
            type: 'midboss',
            vx: -1,
            vy: 1,
            img: this.imgHeavy, // reuse heavy image for midboss if no specific one
            shotTimer: 0,
            state: 'enter'
        });
        UI.showDialog("WARNING: HIGH ENERGY TARGET");
    },
    
    spawnBoss() {
        Game.enemies.push({
            x: Game.canvas.width + 100,
            y: Game.canvas.height / 2,
            width: 150,
            height: 150,
            hp: 100,
            maxHp: 100,
            type: 'boss',
            vx: -1.5,
            vy: 1,
            img: this.imgBoss,
            shotTimer: 0,
            state: 'enter',
            phase: 1
        });
        UI.showDialog("DANGER: BOSS APPROACHING");
        AudioSys.stopBGM();
        AudioSys.playBGM();
    },
    
    update(dt) {
        for (let i = Game.enemies.length - 1; i >= 0; i--) {
            let e = Game.enemies[i];
            e.timer += dt;
            
            // Movement & Shooting
            if (e.type === 'drone') {
                e.x += e.vx * 1.5; // Fast
                // Drone occasionally shoots straight
                e.shotTimer += dt;
                if (e.shotTimer > 1500 && Math.random() > 0.5) {
                    e.shotTimer = 0;
                    Game.enemyBullets.push({
                        x: e.x, y: e.y, vx: -5, vy: 0, radius: 4, color: '#00f0ff', type: 'enemy'
                    });
                }
            } else if (e.type === 'weaver') {
                e.x += e.vx;
                // Sine wave movement
                e.y = e.startY + Math.sin(e.timer / 300) * 80;
                e.shotTimer += dt;
                if (e.shotTimer > 2000) {
                    e.shotTimer = 0;
                    // Aim at player
                    let dx = Player.x - e.x;
                    let dy = Player.y - e.y;
                    let dist = Math.hypot(dx, dy);
                    Game.enemyBullets.push({
                        x: e.x, y: e.y, vx: (dx/dist)*4, vy: (dy/dist)*4, radius: 4, color: '#ff0055', type: 'enemy'
                    });
                }
            } else if (e.type === 'heavy') {
                e.x += e.vx * 0.5; // Slow
                e.shotTimer += dt;
                if (e.shotTimer > 1500) {
                    e.shotTimer = 0;
                    // Spread shot
                    for (let a = -1; a <= 1; a++) {
                        Game.enemyBullets.push({
                            x: e.x, y: e.y, vx: -3, vy: a * 1.5, radius: 5, color: '#ffaa00', type: 'enemy'
                        });
                    }
                }
            } else if (e.type === 'midboss') {
                if (e.state === 'enter') {
                    e.x -= 1;
                    if (e.x < Game.canvas.width - 100) e.state = 'fight';
                } else {
                    e.y += e.vy;
                    if (e.y > Game.canvas.height - e.height/2 || e.y < e.height/2) e.vy *= -1;
                    
                    e.shotTimer += dt;
                    if (e.shotTimer > 1000) {
                        e.shotTimer = 0;
                        for (let a = -1; a <= 1; a++) {
                            Game.enemyBullets.push({
                                x: e.x, y: e.y, vx: -4, vy: a * 2, radius: 6, color: '#ffaa00', type: 'enemy'
                            });
                        }
                    }
                }
            } else if (e.type === 'boss') {
                if (e.state === 'enter') {
                    e.x -= 0.5;
                    if (e.x < Game.canvas.width - 120) e.state = 'fight';
                } else {
                    e.y += e.vy;
                    if (e.y > Game.canvas.height - e.height/2 || e.y < e.height/2) e.vy *= -1;
                    
                    if (e.hp < e.maxHp / 2 && e.phase === 1) {
                        e.phase = 2;
                        UI.showDialog("BOSS ENTERING PHASE 2");
                    }
                    
                    e.shotTimer += dt;
                    let threshold = e.phase === 1 ? 800 : 500;
                    if (e.shotTimer > threshold) {
                        e.shotTimer = 0;
                        let dx = Player.x - e.x;
                        let dy = Player.y - e.y;
                        let dist = Math.hypot(dx, dy);
                        let bx = (dx/dist) * 5;
                        let by = (dy/dist) * 5;
                        
                        Game.enemyBullets.push({
                            x: e.x, y: e.y, vx: bx, vy: by, radius: 8, color: '#ff0000', type: 'enemy'
                        });
                        
                        if (e.phase === 2) {
                            Game.enemyBullets.push({
                                x: e.x, y: e.y - 40, vx: -5, vy: 0, radius: 10, color: '#ff5555', type: 'enemy'
                            });
                            Game.enemyBullets.push({
                                x: e.x, y: e.y + 40, vx: -5, vy: 0, radius: 10, color: '#ff5555', type: 'enemy'
                            });
                        }
                    }
                }
            }
            
            // Remove if off screen (left side)
            if (e.x < -100) {
                Game.enemies.splice(i, 1);
            }
        }
    },
    
    draw(ctx) {
        Game.enemies.forEach(e => {
            ctx.save();
            ctx.translate(e.x, e.y);
            
            if (e.img && e.img.complete && e.img.naturalWidth > 0) {
                let aspect = e.img.naturalWidth / e.img.naturalHeight;
                let drawWidth = e.width;
                let drawHeight = e.height;
                if (aspect > 1) {
                    drawHeight = e.width / aspect;
                } else {
                    drawWidth = e.height * aspect;
                }
                ctx.drawImage(e.img, -drawWidth/2, -drawHeight/2, drawWidth, drawHeight);
            } else {
                ctx.fillStyle = e.type === 'boss' ? '#aa0000' : (e.type === 'midboss' ? '#ffaa00' : '#ff00aa');
                ctx.fillRect(-e.width/2, -e.height/2, e.width, e.height);
            }
            ctx.restore();
            
            // Boss HP bar (above boss)
            if (e.type === 'boss' || e.type === 'midboss') {
                ctx.fillStyle = 'rgba(0,0,0,0.5)';
                ctx.fillRect(e.x - 50, e.y - e.height/2 - 20, 100, 5);
                ctx.fillStyle = '#ff0055';
                ctx.fillRect(e.x - 50, e.y - e.height/2 - 20, 100 * (e.hp / (e.type==='boss'?e.maxHp:30)), 5);
            }
        });
    }
};
