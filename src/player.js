/**
 * 玩家模組 (Player Module)
 * 控制玩家綠色方塊的屬性與移動行為
 */
export class Player {
  /**
   * @param {number} canvasWidth - 畫布寬度
   * @param {number} canvasHeight - 畫布高度
   */
  constructor(canvasWidth, canvasHeight) {
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;

    // 方塊尺寸與位置
    this.width = 40;
    this.height = 40;
    this.x = (canvasWidth - this.width) / 2;
    this.y = canvasHeight - this.height - 30; // 距離畫布底部 30px

    // 移動速度 (px/frame)
    this.speed = 6;
    this.color = '#2ecc71'; // 綠色
  }

  /**
   * 根據按鍵狀態更新方塊位置
   * @param {Object} keys - 按鍵狀態物件
   */
  update(keys) {
    if (keys['ArrowLeft'] || keys['KeyA']) {
      this.x -= this.speed;
    }
    if (keys['ArrowRight'] || keys['KeyD']) {
      this.x += this.speed;
    }

    // 邊界碰撞限制 (防止移出畫布左右邊緣)
    if (this.x < 0) {
      this.x = 0;
    }
    if (this.x + this.width > this.canvasWidth) {
      this.x = this.canvasWidth - this.width;
    }
  }

  /**
   * 繪製綠色方塊
   * @param {CanvasRenderingContext2D} ctx - 畫布渲染上下文
   */
  draw(ctx) {
    ctx.fillStyle = this.color;
    ctx.fillRect(this.x, this.y, this.width, this.height);

    // 邊框描繪增添質感
    ctx.strokeStyle = '#27ae60';
    ctx.lineWidth = 2;
    ctx.strokeRect(this.x, this.y, this.width, this.height);
  }
}
