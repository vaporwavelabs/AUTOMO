import cv2
import threading
import logging
import base64
import time

logger = logging.getLogger(__name__)

class VisionManager:
    _instance = None
    _lock = threading.Lock()

    def __new__(cls, *args, **kwargs):
        with cls._lock:
            if cls._instance is None:
                cls._instance = super(VisionManager, cls).__new__(cls)
                cls._instance._init()
            return cls._instance

    def _init(self):
        self.camera = None
        self.is_running = False
        self.latest_frame = None
        self.frame_lock = threading.Lock()
        self.camera_thread = None

    def start(self, camera_index=0):
        if self.is_running:
            return True
            
        logger.info(f"Attempting to initialize camera {camera_index}...")
        for api_pref in [cv2.CAP_ANY, cv2.CAP_DSHOW, cv2.CAP_MSMF]:
            self.camera = cv2.VideoCapture(camera_index, api_pref)
            if self.camera.isOpened():
                # Verify we can actually pull a frame
                ret, _ = self.camera.read()
                if ret:
                    self.is_running = True
                    self.camera_thread = threading.Thread(target=self._capture_loop, daemon=True)
                    self.camera_thread.start()
                    logger.info(f"Vision system started on index {camera_index} with API {api_pref}.")
                    return True
                self.camera.release()
                
        logger.error(f"Failed to open camera index {camera_index} on all APIs.")
        self.camera = None
        return False

    def stop(self):
        self.is_running = False
        if self.camera_thread:
            self.camera_thread.join(timeout=2)
        if self.camera:
            self.camera.release()
            self.camera = None
        logger.info("Vision system stopped.")

    def _capture_loop(self):
        while self.is_running and self.camera:
            ret, frame = self.camera.read()
            if not ret:
                time.sleep(0.1)
                continue
            
            with self.frame_lock:
                self.latest_frame = frame

            time.sleep(1/30.0)  # Aim for 30 FPS

    def get_latest_frame_jpg(self):
        with self.frame_lock:
            if self.latest_frame is None:
                return None
            ret, buffer = cv2.imencode('.jpg', self.latest_frame)
            if ret:
                return buffer.tobytes()
            return None

    def get_latest_frame_base64(self):
        jpg_bytes = self.get_latest_frame_jpg()
        if jpg_bytes:
            return base64.b64encode(jpg_bytes).decode('utf-8')
        return None

vision_manager = VisionManager()
