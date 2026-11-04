/**
 * 組員擴充模組範本 (Module Template)
 * 組員可複製此檔案建立新功能模組（如障礙物、計分、音效、道具等）
 */
export class ExampleModule {
  constructor(canvasWidth, canvasHeight) {
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
  }

  /**
   * 模組更新邏輯（每幀執行）
   */
  update() {
    // 在此撰寫模組邏輯
  }

  /**
   * 模組繪製邏輯（每幀執行）
   * @param {CanvasRenderingContext2D} ctx
   */
  draw(ctx) {
    // 在此繪製模組元素
  }
}
