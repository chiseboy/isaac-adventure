class Enemy {
    constructor(scene, x, y, name = 'PUNK') {
        this.scene = scene;

        this.maxHealth = 40;
        this.health = this.maxHealth;

        this.speed = 100;
        this.attackRange = 66;
        this.attackCooldown = 900;
        this.lastAttackTime = -9999;

        this.isDead = false;
        this.invulnerableUntil = 0;

        this.container = scene.add.container(x, y);
        this.container.setSize(50, 86);

        this.shadow = scene.add.ellipse(0, 38, 56, 17, 0x000000, 0.25);

        this.bodyShape = scene.add.rectangle(0, 0, 40, 72, 0xb32d2d);
        this.bodyShape.setStrokeStyle(3, 0x2c0808, 1);

        this.head = scene.add.circle(0, -40, 17, 0xd89f73);
        this.head.setStrokeStyle(3, 0x3a1d12, 1);

        this.label = scene.add.text(0, -77, name, {
            fontFamily: 'Arial',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#ffd9d9',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.container.add([
            this.shadow,
            this.bodyShape,
            this.head,
            this.label
        ]);

        scene.physics.add.existing(this.container);

        this.body = this.container.body;
        this.body.setSize(40, 32);
        this.body.setOffset(5, 45);
        this.body.setCollideWorldBounds(true);
    }

    update(player, time) {
        if (this.isDead || !player || player.health <= 0) {
            this.body.setVelocity(0);
            return;
        }

        const dx = player.container.x - this.container.x;
        const dy = player.container.y - this.container.y;

        const distance = Math.hypot(dx, dy * 1.25);

        if (distance > this.attackRange) {
            const length = Math.hypot(dx, dy) || 1;

            this.body.setVelocity(
                (dx / length) * this.speed,
                (dy / length) * this.speed * 0.72
            );
        } else {
            this.body.setVelocity(0);

            if (time - this.lastAttackTime >= this.attackCooldown) {
                this.lastAttackTime = time;
                player.takeDamage(10, this.container.x);
                this.scene.cameras.main.shake(80, 0.0025);
                this.scene.updateHUD();
            }
        }

        this.container.setDepth(Math.round(this.container.y));
    }

    takeDamage(amount, fromX, time) {
        if (this.isDead || time < this.invulnerableUntil) {
            return;
        }

        this.invulnerableUntil = time + 180;
        this.health = Math.max(0, this.health - amount);

        const knockDirection = this.container.x >= fromX ? 1 : -1;

        this.body.setVelocityX(320 * knockDirection);

        this.bodyShape.setFillStyle(0xff7373);

        this.scene.time.delayedCall(120, () => {
            if (!this.isDead) {
                this.bodyShape.setFillStyle(0xb32d2d);
            }
        });

        if (this.health <= 0) {
            this.die();
        }
    }

    die() {
        this.isDead = true;
        this.body.setVelocity(0);
        this.body.enable = false;

        this.label.setText('KO');
        this.bodyShape.setFillStyle(0x4b2020);

        this.scene.tweens.add({
            targets: this.container,
            alpha: 0,
            y: this.container.y + 20,
            duration: 700,
            delay: 250,
            onComplete: () => {
                this.container.destroy();
            }
        });
    }
}
