import * as ex from 'excalibur';

export class MillionaireGame {
  public engine: ex.Engine;
  private onStateChangeCallback: (step: number, hasLost: boolean) => void;
  private currentStep: number = 0;

  constructor(canvasElement: HTMLCanvasElement, onStateChange: (step: number, hasLost: boolean) => void) {
    this.onStateChangeCallback = onStateChange;

    // Initialize the Excalibur Engine instance inside the canvas
    this.engine = new ex.Engine({
      canvasElement: canvasElement,
      width: 800,
      height: 600,
      backgroundColor: ex.Color.fromHex('#16171d'), // Matches dark theme variable
      displayMode: ex.DisplayMode.FitScreen
    });

    this.start();
  }

  private start() {
    this.engine.start();
    // You will add your Excalibur Scenes and UI Actors here later!
    this.onStateChangeCallback(this.currentStep, false);
  }

  public submitAnswer(isCorrect: boolean) {
    if (!isCorrect) {
      this.onStateChangeCallback(this.currentStep, true);
      return;
    }
    this.currentStep++;
    this.onStateChangeCallback(this.currentStep, false);
  }

  public reset() {
  this.currentStep = 0;
  this.onStateChangeCallback(this.currentStep, false);
}

  public destroy() {
    this.engine.stop();
  }
}