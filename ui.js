const UI = {
    init() {
        this.scoreDisplay = document.getElementById('score-display');
        this.lifeContainer = document.getElementById('life-container');
        this.itemIcon = document.getElementById('item-icon');
        this.dialogText = document.getElementById('dialog-text');
        this.startScreen = document.getElementById('start-screen');
        this.gameOverScreen = document.getElementById('game-over-screen');
        this.clearScreen = document.getElementById('clear-screen');
        this.finalScore = document.getElementById('final-score');
        this.clearScore = document.getElementById('clear-score');
        
        // Setup item clicks
        const itemSlots = document.querySelectorAll('.hud-item');
        itemSlots.forEach(slot => {
            const handleItemClick = (e) => {
                e.preventDefault();
                if (Game.state === 'playing') {
                    const itemName = slot.getAttribute('data-item');
                    Item.useItem(itemName);
                }
            };
            slot.addEventListener('click', handleItemClick);
            slot.addEventListener('touchstart', handleItemClick, {passive: false});
        });
    },
    
    updateScore(score) {
        this.scoreDisplay.innerText = score.toString().padStart(8, '0');
    },
    
    updateLife(life, maxLife) {
        this.lifeContainer.innerHTML = '';
        for (let i = 0; i < maxLife; i++) {
            const block = document.createElement('div');
            block.className = 'ap-block';
            if (i >= life) {
                block.classList.add('empty');
            }
            this.lifeContainer.appendChild(block);
        }
    },
    
    updateItemCounts(inventory) {
        for (const [itemName, count] of Object.entries(inventory)) {
            const countEl = document.getElementById(`count-${itemName}`);
            const slotEl = document.querySelector(`.hud-item[data-item="${itemName}"]`);
            if (countEl && slotEl) {
                countEl.innerText = count;
                if (count <= 0) {
                    slotEl.classList.add('empty');
                } else {
                    slotEl.classList.remove('empty');
                }
            }
        }
    },
    
    showDialog(text) {
        this.dialogText.style.animation = 'none';
        this.dialogText.offsetHeight; // trigger reflow
        this.dialogText.innerText = text;
        this.dialogText.style.animation = 'typing 2s steps(20, end)';
    },
    
    triggerCutin(itemName, text) {
        const container = document.getElementById('cutin-container');
        const img = document.getElementById('cutin-img');
        const textEl = document.getElementById('cutin-text');
        const bg = container.querySelector('.cutin-bg');
        
        const idMap = {
            'dokan': 'img-item-dokan',
            'proto': 'img-item-proto',
            'gold': 'img-item-gold',
            'hato': 'img-item-hato',
            'player': 'img-player'
        };
        img.src = document.getElementById(idMap[itemName]).src;
        textEl.innerText = text;
        
        container.style.display = 'block';
        bg.style.animation = 'cutinBgAnim 2.5s forwards';
        img.style.animation = 'cutinImgAnim 2.5s forwards';
        textEl.style.animation = 'cutinTextAnim 2.5s forwards';
        
        setTimeout(() => {
            container.style.display = 'none';
            bg.style.animation = '';
            img.style.animation = '';
            textEl.style.animation = '';
        }, 2500);
    },
    
    showStartScreen() {
        this.startScreen.style.display = 'flex';
        this.gameOverScreen.style.display = 'none';
        this.clearScreen.style.display = 'none';
        document.getElementById('hud-area').style.display = 'none';
    },
    
    hideScreens() {
        this.startScreen.style.display = 'none';
        this.gameOverScreen.style.display = 'none';
        this.clearScreen.style.display = 'none';
        document.getElementById('hud-area').style.display = 'flex';
    },
    
    showGameOver(score) {
        this.finalScore.innerText = score;
        this.gameOverScreen.style.display = 'flex';
    },
    
    showClear(score) {
        this.clearScore.innerText = score;
        this.clearScreen.style.display = 'flex';
    },
    
    shakeScreen() {
        const container = document.getElementById('game-container');
        container.classList.add('shake');
        setTimeout(() => {
            container.classList.remove('shake');
        }, 500);
    }
};
