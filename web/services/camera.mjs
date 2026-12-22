import { FilesetResolver, PoseLandmarker } from "../vendor/mediapipe/vision_bundle.mjs";

// La cámara y la inferencia viven en el navegador.
export class PoseCamera {
  constructor(video, onFrame, onError) {
    this.video = video;
    this.onFrame = onFrame;
    this.onError = onError;
    this.model = null;
    this.modelName = null;
    this.stream = null;
    this.active = false;
    this.generation = 0;
    this.frame = 0;
    this.lastVideoTime = -1;
  }
  async start(modelName) {
    const generation = ++this.generation;
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("Abre la página desde localhost.");
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
        audio: false,
      });
      if (generation !== this.generation) {
        stream.getTracks().forEach((t) => t.stop());
        return false;
      }
      this.stream = stream;
      if (!this.model || this.modelName !== modelName) {
        this.model?.close();
        this.model = null;
        const files = await FilesetResolver.forVisionTasks("/vendor/mediapipe/wasm");
        const model = await PoseLandmarker.createFromOptions(files, {
          baseOptions: {
            modelAssetPath: "/models/pose_landmarker_" + modelName + ".task",
            delegate: "CPU",
          },
          runningMode: "VIDEO",
          numPoses: 1,
        });
        if (generation !== this.generation) {
          model.close();
          return false;
        }
        this.model = model;
        this.modelName = modelName;
      }
      this.video.srcObject = stream;
      await this.video.play();
      if (generation !== this.generation) return false;
      this.active = true;
      this.frame = requestAnimationFrame((time) => this.tick(time));
      return true;
    } catch (error) {
      if (generation !== this.generation) return false;
      this.stop();
      throw error;
    }
  }
  tick(time) {
    if (!this.active) return;
    try {
      if (this.video.readyState >= 2 && this.video.currentTime !== this.lastVideoTime) {
        this.lastVideoTime = this.video.currentTime;
        const pose = this.model.detectForVideo(this.video, time).landmarks[0];
        this.onFrame({ pose, width: this.video.videoWidth, height: this.video.videoHeight, time });
      }
      this.frame = requestAnimationFrame((next) => this.tick(next));
    } catch (error) {
      this.stop();
      this.onError(error);
    }
  }
  stop() {
    this.generation++;
    this.active = false;
    cancelAnimationFrame(this.frame);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.video.srcObject = null;
    this.lastVideoTime = -1;
  }
  dispose() {
    this.stop();
    this.model?.close();
    this.model = null;
    this.modelName = null;
  }
}
