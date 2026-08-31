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

        this.shadow = scene.add.ellipse(0, 39, 58, 18, 0x000000, 0.25);

        this.bodyShape = scene.add.rectangle(0, 0, 42, 76, 0x2f78d0);
        this.bodyShape.setStrokeStyle(3, 0xffffff, 0.95);

        this.head = scene.add.circle(0, -43, 18, 0xf0c39b);
        this.head.setStrokeStyle(3, 0x5d3a27, 1);

        this.label = scene.add.text(0, -82, 'ISAAC', {
            fontFamily: 'Arial',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.fist = scene.add.circle(25, 3, 9, 0xf0c39b);
        this.fist.setVisible(false);

        this.container.add([
            this.shadow,
            this.bodyShape,
            this.head,
            this.fist,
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

        if (!this.isAttacking) {
            this.fist.setVisible(false);
        }

        this.container.setDepth(Math.round(this.container.y));
    }

    attack(time) {
        if (time - this.lastAttackTime < this.attackCooldown) {
            return;
        }

        this.lastAttackTime = time;
        this.isAttacking = true;

        this.fist.x = 31 * this.facing;
        this.fist.setVisible(true);

        this.bodyShape.setFillStyle(0x4a92e8);

        this.scene.time.delayedCall(this.attackDuration, () => {
            this.isAttacking = false;
            this.fist.setVisible(false);
            this.bodyShape.setFillStyle(0x2f78d0);
        });

        this.scene.tryPlayerAttack();
    }

    takeDamage(amount, fromX) {
        if (this.health <= 0) return;

        this.health = Math.max(0, this.health - amount);

        const knockDirection = this.container.x >= fromX ? 1 : -1;

        this.body.setVelocityX(240 * knockDirection);

        this.bodyShape.setFillStyle(0xff6b6b);

        this.scene.time.delayedCall(130, () => {
            if (this.health > 0) {
                this.bodyShape.setFillStyle(0x2f78d0);
            }
        });

        if (this.health <= 0) {
            this.body.setVelocity(0);
            this.bodyShape.setFillStyle(0x555555);
            this.label.setText('DOWN!');
        }
    }

    getAttackRect() {
        const x = this.container.x + (this.facing * 52) - 30;
        const y = this.container.y - 34;

        return new Phaser.Geom.Rectangle(x, y, 60, 70);
    }
}
