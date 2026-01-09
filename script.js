// DOM 元素
const angryBtn = document.getElementById('angry-btn');
const notAngryBtn = document.getElementById('not-angry-btn');
const questionScreen = document.getElementById('question-screen');
const fireworksScreen = document.getElementById('fireworks-screen');
const loveMessage = document.getElementById('love-message');
const canvas = document.getElementById('fireworks-canvas');
const ctx = canvas.getContext('2d');

// 状态变量
let clickCount = 0;
let scale = 1;
let isTrapped = false;

// 甜蜜的话语
const sweetMessages = [
    "宝贝不要生气啦~",
    "都是我的错，原谅我好不好？",
    "看在我这么可爱的份上~",
    "我以后再也不敢了！",
    "生气会变老的哦~",
    "我会心疼的...",
    "求求你点那个绿色按钮！",
    "我知道你舍不得生我气~",
    "爱你爱你超级爱你！",
    "你不原谅我我就不起来了！"
];

// 获取"不生气了"按钮的当前覆盖范围
function getNotAngryBtnCoverage() {
    const rect = notAngryBtn.getBoundingClientRect();
    return {
        left: rect.left,
        right: rect.right,
        top: rect.top,
        bottom: rect.bottom,
        centerX: rect.left + rect.width / 2,
        centerY: rect.top + rect.height / 2,
        width: rect.width,
        height: rect.height
    };
}

// 获取"非常生气"按钮的当前位置
function getAngryBtnRect() {
    return angryBtn.getBoundingClientRect();
}

// 检查两个矩形是否重叠
function isOverlapping(rect1, rect2, padding = 30) {
    return !(rect1.right + padding < rect2.left ||
        rect1.left - padding > rect2.right ||
        rect1.bottom + padding < rect2.top ||
        rect1.top - padding > rect2.bottom);
}

// 寻找安全位置（远离"不生气了"按钮）
function findSafePosition() {
    const notAngryRect = getNotAngryBtnCoverage();
    const angryRect = getAngryBtnRect();
    const angryWidth = angryRect.width;
    const angryHeight = angryRect.height;

    const screenWidth = window.innerWidth;
    const screenHeight = window.innerHeight;

    // 可移动的边界（留出边距）
    const margin = 20;
    const minX = margin;
    const maxX = screenWidth - angryWidth - margin;
    const minY = margin + 100; // 顶部留出空间给标题
    const maxY = screenHeight - angryHeight - margin - 100; // 底部留出空间给消息

    // 如果屏幕空间太小，直接失败
    if (maxX < minX || maxY < minY) return null;

    // 动态调整安全距离：随着不生气了按钮变大，允许更近的距离
    // 基础padding为30，每放大一次减小一点，最小为5
    const dynamicPadding = Math.max(5, 30 - scale * 2);

    // 策略1：随机尝试多次
    let bestPosition = null;
    let maxDistance = 0;

    for (let i = 0; i < 100; i++) {
        const testX = minX + Math.random() * (maxX - minX);
        const testY = minY + Math.random() * (maxY - minY);

        const testRect = {
            left: testX,
            right: testX + angryWidth,
            top: testY,
            bottom: testY + angryHeight
        };

        if (!isOverlapping(testRect, notAngryRect, dynamicPadding)) {
            // 计算距离中心点的距离，越远越好
            const dx = testX + angryWidth / 2 - notAngryRect.centerX;
            const dy = testY + angryHeight / 2 - notAngryRect.centerY;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist > maxDistance) {
                maxDistance = dist;
                bestPosition = { x: testX, y: testY };
            }
        }
    }

    if (bestPosition) return bestPosition;

    // 策略2：网格扫描（如果随机失败）
    // 将屏幕分成网格，寻找所有可用位置
    const stepX = angryWidth / 2;
    const stepY = angryHeight / 2;

    for (let x = minX; x <= maxX; x += stepX) {
        for (let y = minY; y <= maxY; y += stepY) {
            const testRect = {
                left: x,
                right: x + angryWidth,
                top: y,
                bottom: y + angryHeight
            };

            if (!isOverlapping(testRect, notAngryRect, dynamicPadding)) {
                return { x, y }; // 找到任意一个可行位置即可
            }
        }
    }

    // 策略3：如果还是找不到，尝试四个角落（减少padding到0）
    const corners = [
        { x: minX, y: minY },
        { x: maxX, y: minY },
        { x: minX, y: maxY },
        { x: maxX, y: maxY }
    ];

    for (const corner of corners) {
        const testRect = {
            left: corner.x,
            right: corner.x + angryWidth,
            top: corner.y,
            bottom: corner.y + angryHeight
        };

        if (!isOverlapping(testRect, notAngryRect, 0)) {
            return corner;
        }
    }

    // 确实无处可逃
    return null;
}

// 移动"非常生气"按钮到新位置
function moveAngryBtn(position) {
    angryBtn.style.transition = 'all 0.2s ease-out';
    angryBtn.style.left = position.x + 'px';
    angryBtn.style.top = position.y + 'px';
    angryBtn.style.transform = 'none';
}

// 处理点击"非常生气"按钮
function handleAngryClick(e) {
    e.preventDefault();
    if (isTrapped) return;

    clickCount++;

    // 放大"不生气了"按钮
    scale *= 1.4;

    // 平滑放大动画
    notAngryBtn.style.transition = 'all 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
    notAngryBtn.style.transform = `translate(-50%, -50%) scale(${scale})`;

    // 显示甜蜜的话
    showSweetMessage();

    // 等待"不生气了"按钮放大完成后，再让"非常生气"按钮逃跑
    setTimeout(() => {
        // 如果按钮足够大，覆盖全屏
        if (scale >= 6) {
            coverFullScreen();
        } else {
            // 寻找安全位置并逃跑
            const safePosition = findSafePosition();
            if (safePosition) {
                moveAngryBtn(safePosition);
            } else {
                // 无处可逃，被困住了
                triggerTrappedAnimation();
            }
        }
    }, 100);
}

// 覆盖全屏
function coverFullScreen() {
    isTrapped = true;

    // 计算需要多大的scale才能覆盖全屏
    const screenWidth = window.innerWidth;
    const screenHeight = window.innerHeight;
    const screenDiagonal = Math.sqrt(screenWidth * screenWidth + screenHeight * screenHeight);
    const btnSize = 200; // 按钮大约的尺寸
    const fullScreenScale = (screenDiagonal / btnSize) * 1.5;

    notAngryBtn.style.transition = 'all 1s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
    notAngryBtn.style.transform = `translate(-50%, -50%) scale(${fullScreenScale})`;
    notAngryBtn.style.borderRadius = '0';
    notAngryBtn.style.zIndex = '1000';

    // 隐藏"非常生气"按钮
    angryBtn.style.transition = 'all 0.5s ease-in';
    angryBtn.style.opacity = '0';
    angryBtn.style.transform = 'scale(0)';

    setTimeout(() => {
        angryBtn.style.display = 'none';
    }, 500);
}

// 触发被困住的动画
function triggerTrappedAnimation() {
    isTrapped = true;

    // 先挣扎抖动
    angryBtn.style.transition = 'transform 0.05s ease-in-out';

    let shakeCount = 0;
    const currentRect = getAngryBtnRect();
    const shakeInterval = setInterval(() => {
        const shakeX = (Math.random() - 0.5) * 15;
        const shakeY = (Math.random() - 0.5) * 15;
        angryBtn.style.left = (currentRect.left + shakeX) + 'px';
        angryBtn.style.top = (currentRect.top + shakeY) + 'px';
        shakeCount++;

        if (shakeCount > 20) {
            clearInterval(shakeInterval);

            // 被吞噬消失
            angryBtn.style.transition = 'all 0.6s ease-in';
            angryBtn.style.opacity = '0';
            angryBtn.style.transform = 'scale(0) rotate(360deg)';

            setTimeout(() => {
                angryBtn.style.display = 'none';
                // 让"不生气了"按钮继续放大覆盖全屏
                coverFullScreen();
            }, 600);
        }
    }, 40);
}

// 显示甜蜜的话
function showSweetMessage() {
    const messageIndex = Math.min(clickCount - 1, sweetMessages.length - 1);
    loveMessage.textContent = sweetMessages[messageIndex];
    loveMessage.style.animation = 'none';
    loveMessage.offsetHeight; // 触发重绘
    loveMessage.style.animation = 'fadeInUp 0.5s ease-out';
}

// 处理点击"不生气了"按钮
function handleNotAngryClick() {
    questionScreen.classList.remove('active');
    fireworksScreen.classList.add('active');

    // 初始化画布
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // 开始烟花
    startFireworks();

    // 开始飘落心形
    startHeartsRain();
}

// 调整画布大小
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

// 烟花类
class Firework {
    constructor() {
        this.reset();
    }

    reset() {
        this.x = Math.random() * canvas.width;
        this.y = canvas.height;
        this.targetY = Math.random() * canvas.height * 0.5 + 50;
        this.speed = 8 + Math.random() * 4;
        this.angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.3;
        this.velocity = {
            x: Math.cos(this.angle) * this.speed,
            y: Math.sin(this.angle) * this.speed
        };
        this.color = `hsl(${Math.random() * 60 + 320}, 100%, 60%)`; // 粉红色系
        this.trail = [];
        this.exploded = false;
        this.particles = [];
    }

    update() {
        if (!this.exploded) {
            // 上升阶段
            this.trail.push({ x: this.x, y: this.y });
            if (this.trail.length > 10) this.trail.shift();

            this.x += this.velocity.x;
            this.y += this.velocity.y;
            this.velocity.y += 0.1; // 重力

            if (this.y <= this.targetY || this.velocity.y >= 0) {
                this.explode();
            }
        } else {
            // 爆炸阶段
            for (let i = this.particles.length - 1; i >= 0; i--) {
                const p = this.particles[i];
                p.x += p.velocity.x;
                p.y += p.velocity.y;
                p.velocity.y += 0.05;
                p.velocity.x *= 0.99;
                p.velocity.y *= 0.99;
                p.alpha -= 0.01;
                p.size *= 0.98;

                if (p.alpha <= 0) {
                    this.particles.splice(i, 1);
                }
            }

            if (this.particles.length === 0) {
                this.reset();
            }
        }
    }

    explode() {
        this.exploded = true;
        const particleCount = 80 + Math.random() * 40;

        for (let i = 0; i < particleCount; i++) {
            const angle = (Math.PI * 2 / particleCount) * i;
            const speed = 2 + Math.random() * 4;
            this.particles.push({
                x: this.x,
                y: this.y,
                velocity: {
                    x: Math.cos(angle) * speed,
                    y: Math.sin(angle) * speed
                },
                color: this.color,
                alpha: 1,
                size: 3 + Math.random() * 2
            });
        }
    }

    draw() {
        if (!this.exploded) {
            // 绘制轨迹
            for (let i = 0; i < this.trail.length; i++) {
                const t = this.trail[i];
                ctx.beginPath();
                ctx.arc(t.x, t.y, 2, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(255, 200, 200, ${i / this.trail.length * 0.5})`;
                ctx.fill();
            }

            // 绘制火花头
            ctx.beginPath();
            ctx.arc(this.x, this.y, 4, 0, Math.PI * 2);
            ctx.fillStyle = this.color;
            ctx.fill();
        } else {
            // 绘制爆炸粒子
            for (const p of this.particles) {
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fillStyle = p.color.replace(')', `, ${p.alpha})`).replace('hsl', 'hsla');
                ctx.fill();
            }
        }
    }
}

// 烟花数组
let fireworks = [];

// 开始烟花动画
function startFireworks() {
    // 创建多个烟花
    for (let i = 0; i < 5; i++) {
        setTimeout(() => {
            fireworks.push(new Firework());
        }, i * 500);
    }

    // 持续添加新烟花
    setInterval(() => {
        if (fireworks.length < 8) {
            fireworks.push(new Firework());
        }
    }, 800);

    // 动画循环
    animateFireworks();
}

function animateFireworks() {
    ctx.fillStyle = 'rgba(10, 10, 26, 0.2)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (const firework of fireworks) {
        firework.update();
        firework.draw();
    }

    requestAnimationFrame(animateFireworks);
}

// 飘落心形
function startHeartsRain() {
    const heartsContainer = document.querySelector('.hearts-rain');
    const hearts = ['❤️', '💕', '💖', '💗', '💓', '💘', '💝'];

    function createHeart() {
        const heart = document.createElement('div');
        heart.className = 'falling-heart';
        heart.textContent = hearts[Math.floor(Math.random() * hearts.length)];
        heart.style.left = Math.random() * 100 + '%';
        heart.style.fontSize = (16 + Math.random() * 24) + 'px';
        heart.style.animationDuration = (4 + Math.random() * 4) + 's';
        heartsContainer.appendChild(heart);

        setTimeout(() => {
            heart.remove();
        }, 8000);
    }

    // 初始创建一些心形
    for (let i = 0; i < 10; i++) {
        setTimeout(createHeart, i * 200);
    }

    // 持续创建心形
    setInterval(createHeart, 400);
}

// 初始化
function init() {
    angryBtn.addEventListener('click', handleAngryClick);
    angryBtn.addEventListener('touchstart', handleAngryClick);

    notAngryBtn.addEventListener('click', handleNotAngryClick);

    // 防止按钮被长按选中
    angryBtn.addEventListener('contextmenu', e => e.preventDefault());
    notAngryBtn.addEventListener('contextmenu', e => e.preventDefault());
}

// 启动
init();
