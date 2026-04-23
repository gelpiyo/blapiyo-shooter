const Item = {
    inventory: {
        dokan: 1,
        proto: 1,
        gold: 1,
        hato: 1
    },
    
    init() {
        this.inventory = {
            dokan: 1,
            proto: 1,
            gold: 1,
            hato: 1
        };
        UI.updateItemCounts(this.inventory);
    },
    
    add(itemName) {
        if (this.inventory[itemName] !== undefined) {
            this.inventory[itemName]++;
            UI.updateItemCounts(this.inventory);
        }
    },
    
    useItem(itemName) {
        if (!itemName || this.inventory[itemName] <= 0) return;
        
        this.inventory[itemName]--;
        UI.updateItemCounts(this.inventory);
        UI.shakeScreen();
        AudioSys.playItemUse();
        
        let cutinPhrase = "必殺アイテムだっぴよ！";
        if (itemName === 'dokan') cutinPhrase = "吹っ飛べえええっ！！";
        if (itemName === 'proto') cutinPhrase = "限界突破だっぴよ！";
        if (itemName === 'gold') cutinPhrase = "黄金の雨を降らせるっぴよ！";
        if (itemName === 'hato') cutinPhrase = "無敵の装甲を展開！";
        
        UI.triggerCutin(itemName, cutinPhrase);
        UI.showDialog(cutinPhrase);
        
        // Delay the effect slightly to match the cutin
        setTimeout(() => {
            switch(itemName) {
                case 'dokan':
                    this.effectDokan();
                    break;
                case 'proto':
                    this.effectProto();
                    break;
                case 'gold':
                    this.effectGold();
                    break;
                case 'hato':
                    this.effectHato();
                    break;
            }
        }, 1000);
    },
    
    effectDokan() {
        // Explodes in right 2/3 of screen, kills normal enemies, damages boss
        Game.particles.push({
            x: Game.canvas.width * 0.66,
            y: Game.canvas.height / 2,
            radius: 10,
            maxRadius: Game.canvas.width / 1.5,
            color: 'rgba(255, 100, 0, 0.8)',
            life: 1.0,
            type: 'explosion_wave'
        });
        
        // Damage enemies
        Game.enemies.forEach(e => {
            if (e.x > Game.canvas.width * 0.33) {
                if (e.type === 'boss') {
                    e.hp -= 20;
                } else {
                    e.hp = 0;
                }
            }
        });
        AudioSys.playExplosion();
    },
    
    effectProto() {
        // Move speed x4 for 10s
        Player.speedMultiplier = 4;
        Game.particles.push({
            x: Player.x,
            y: Player.y,
            life: 10.0,
            type: 'aura',
            color: 'rgba(0, 255, 255, 0.5)'
        });
        setTimeout(() => {
            Player.speedMultiplier = 1;
        }, 10000);
    },
    
    effectGold() {
        // Drop coins for 3s
        let count = 0;
        const interval = setInterval(() => {
            if (Game.state !== 'playing') {
                clearInterval(interval);
                return;
            }
            Game.playerBullets.push({
                x: Game.canvas.width / 2 + Math.random() * (Game.canvas.width / 2),
                y: -20,
                vx: -2, // Move left slightly while falling
                vy: 10, // falling down
                radius: 15,
                color: '#ffd700',
                type: 'coin',
                damage: 5
            });
            count++;
            if (count > 30) clearInterval(interval);
        }, 100);
    },
    
    effectHato() {
        // Invincible for 10s
        Player.invincible = true;
        Player.invincibleTimer = 10000;
        Game.particles.push({
            x: Player.x,
            y: Player.y,
            life: 10.0,
            type: 'barrier',
            color: 'rgba(255, 255, 255, 0.5)'
        });
    }
};
