import cv2

def test_cameras():
    available_cameras = []
    # Test first 5 indices
    for i in range(5):
        cap = cv2.VideoCapture(i)
        if cap is None or not cap.isOpened():
            pass
        else:
            ret, frame = cap.read()
            if ret:
                available_cameras.append(i)
            cap.release()
            
    print(f"Available OpenCV Camera Indices: {available_cameras}")

if __name__ == "__main__":
    test_cameras()
