class Player {
    constructor(scene, x, y) {
        this.scene = scene;

        this.maxHealth = 100;
        this.health = this.maxHealth;

        this.walkSpeed = 210;
        this.runSpeed = 330;
        this.facing = 1;

        this.attackCooldown = 350;
        this.lastAttackTime = -9999;
        this.attackDuration = 120;
        this.isAttacking = false;

        this.container = scene.add.container(x, y);
        this.container.setSize(52, 90);

        this.shadow = scene.add.ellipse(0, 40, 78, 22, 0x000000, 0.28);

        this.sprite = scene.add.image(0, 4, 'isaac-idle');
        this.sprite.setOrigin(0.5, 0.88);
        this.sprite.setDisplaySize(118, 134);

        this.label = scene.add.text(0, -88, 'ISAAC', {
            fontFamily: 'Arial',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.container.add([
            this.shadow,
            this.sprite,
            this.label
        ]);

        scene.physics.add.existing(this.container);

        this.body = this.container.body;
        this.body.setSize(42, 34);
        this.body.setOffset(5, 46);
        this.body.setCollideWorldBounds(true);
    }

    update(controls, time) {
        if (this.health <= 0) {
            this.body.setVelocity(0);
            return;
        }

        const movement = controls.getMovement();
        const speed = controls.isRunning() ? this.runSpeed : this.walkSpeed;

        this.body.setVelocity(
            movement.x * speed,
            movement.y * speed * 0.72
        );

        if (movement.x < -0.05) this.facing = -1;
        if (movement.x > 0.05) this.facing = 1;

        if (controls.attackJustPressed()) {
            this.attack(time);
        }

        this.sprite.setFlipX(this.facing < 0);

        this.container.setDepth(Math.round(this.container.y));
    }

    attack(time) {
        if (time - this.lastAttackTime < this.attackCooldown) {
            return;
        }

        this.lastAttackTime = time;
        this.isAttacking = true;

        this.sprite.setScale(
            this.sprite.scaleX * 1.035,
            this.sprite.scaleY * 0.985
        );

        this.scene.time.delayedCall(this.attackDuration, () => {
            this.isAttacking = false;
            this.sprite.setDisplaySize(118, 134);
        });

        this.scene.tryPlayerAttack();
    }

    takeDamage(amount, fromX) {
        if (this.health <= 0) return;

        this.health = Math.max(0, this.health - amount);

        const knockDirection = this.container.x >= fromX ? 1 : -1;

        this.body.setVelocityX(240 * knockDirection);

        this.sprite.setTint(0xff7777);

        this.scene.time.delayedCall(130, () => {
            if (this.health > 0) {
                this.sprite.clearTint();
            }
        });

        if (this.health <= 0) {
            this.body.setVelocity(0);
            this.sprite.setTint(0x666666);
            this.sprite.setAngle(90 * this.facing);
            this.label.setText('DOWN!');
        }
    }

    getAttackRect() {
        const x = this.container.x + (this.facing * 52) - 30;
        const y = this.container.y - 34;

        return new Phaser.Geom.Rectangle(x, y, 60, 70);
    }
}
