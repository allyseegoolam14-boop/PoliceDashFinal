#!/usr/bin/env python3
"""
Video Analysis Module
Detects deepfakes and AI-generated videos using frame analysis
Uses MediaPipe Face Detection and frequency-based deepfake indicators
"""

import json
import sys
import argparse
import time
from pathlib import Path

try:
    import cv2
    CV2_AVAILABLE = True
except ImportError:
    CV2_AVAILABLE = False
    print("WARNING: OpenCV (cv2) not available", file=sys.stderr)

try:
    import mediapipe as mp
    MEDIAPIPE_AVAILABLE = True
except ImportError:
    MEDIAPIPE_AVAILABLE = False
    print("WARNING: MediaPipe not available", file=sys.stderr)

try:
    import numpy as np
    NUMPY_AVAILABLE = True
except ImportError:
    NUMPY_AVAILABLE = False


def extract_frames(video_path, num_frames=30):
    """Extract sample frames from video"""
    frames = []
    
    if not CV2_AVAILABLE:
        return frames
    
    try:
        cap = cv2.VideoCapture(video_path)
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        
        if total_frames == 0:
            return frames
        
        # Calculate frame interval for sampling
        frame_interval = max(1, total_frames // num_frames)
        frame_count = 0
        
        while len(frames) < num_frames:
            ret, frame = cap.read()
            
            if not ret:
                break
            
            if frame_count % frame_interval == 0:
                frames.append(frame)
            
            frame_count += 1
        
        cap.release()
        
    except Exception as e:
        print(f"ERROR: Failed to extract frames: {str(e)}", file=sys.stderr)
    
    return frames


def detect_faces(frame):
    """Detect faces in a frame using MediaPipe"""
    if not MEDIAPIPE_AVAILABLE:
        return []
    
    try:
        mp_face_detection = mp.solutions.face_detection
        
        with mp_face_detection.FaceDetection(model_selection=1, min_detection_confidence=0.5) as face_detection:
            rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            results = face_detection.process(rgb_frame)
            
            if results.detections:
                return results.detections
            
    except Exception as e:
        print(f"WARNING: Face detection failed: {str(e)}", file=sys.stderr)
    
    return []


def analyze_frame_for_deepfake_indicators(frame):
    """Analyze a single frame for deepfake indicators"""
    score = 0
    
    if not CV2_AVAILABLE or not NUMPY_AVAILABLE:
        return score
    
    try:
        # Convert to HSV for better color analysis
        hsv_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
        
        # Check for color bleeding/artifacts (common in deepfakes)
        h, s, v = cv2.split(hsv_frame)
        
        # Analyze saturation uniformity (deepfakes often have inconsistent colors)
        sat_std = np.std(s)
        if sat_std < 15:  # Too uniform saturation
            score += 0.15
        
        # Analyze brightness distribution
        bright_std = np.std(v)
        if bright_std < 10:  # Unnatural brightness distribution
            score += 0.1
        
        # Check for edge artifacts (deepfakes often have blurry edges)
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        edges = cv2.Canny(gray, 50, 150)
        edge_density = np.sum(edges > 0) / edges.size
        
        if edge_density < 0.005:  # Very few edges - too smooth
            score += 0.15
        if edge_density > 0.3:  # Too many edges - unnatural
            score += 0.1
        
        # Analyze for frequency domain artifacts
        # High-frequency content is often missing or corrupted in deepfakes
        f_transform = np.fft.fft2(gray)
        f_shift = np.fft.fftshift(f_transform)
        magnitude_spectrum = np.abs(f_shift)
        
        # Calculate frequency distribution
        center_energy = np.sum(magnitude_spectrum[magnitude_spectrum.shape[0]//3:2*magnitude_spectrum.shape[0]//3,
                                                  magnitude_spectrum.shape[1]//3:2*magnitude_spectrum.shape[1]//3])
        total_energy = np.sum(magnitude_spectrum)
        
        if total_energy > 0:
            center_ratio = center_energy / total_energy
            if center_ratio > 0.95:  # Too much energy in center (unnatural)
                score += 0.2
        
    except Exception as e:
        print(f"WARNING: Frame analysis failed: {str(e)}", file=sys.stderr)
    
    return min(1.0, score)


def analyze_video_for_deepfakes(video_path, num_frames=30):
    """Main video deepfake analysis"""
    start_time = time.time()
    
    result = {
        "deepfake_score": 0.0,
        "ai_score": 0.0,
        "frames_analyzed": 0,
        "face_confidence": 0.0,
        "metadata_warnings": [],
        "processing_time_ms": 0,
        "method": "unavailable"
    }
    
    if not CV2_AVAILABLE:
        result["metadata_warnings"].append("opencv_not_available")
        result["processing_time_ms"] = int((time.time() - start_time) * 1000)
        return result
    
    try:
        # Extract frames
        frames = extract_frames(video_path, num_frames)
        result["frames_analyzed"] = len(frames)
        
        if len(frames) == 0:
            result["metadata_warnings"].append("no_frames_extracted")
            result["processing_time_ms"] = int((time.time() - start_time) * 1000)
            return result
        
        # Analyze each frame
        deepfake_scores = []
        face_detections = []
        
        for frame in frames:
            # Check for deepfake indicators
            frame_score = analyze_frame_for_deepfake_indicators(frame)
            deepfake_scores.append(frame_score)
            
            # Detect faces
            faces = detect_faces(frame)
            face_detections.append(len(faces))
        
        # Calculate average scores
        result["deepfake_score"] = round(np.mean(deepfake_scores) * 100, 2) if deepfake_scores else 0.0
        result["face_confidence"] = round(np.mean(face_detections) / num_frames * 100, 2) if face_detections else 0.0
        
        # AI generation score (similar analysis to deepfake but for generation)
        result["ai_score"] = round(result["deepfake_score"] * 0.7, 2)  # Generally lower for generated videos
        
        # Check video metadata
        cap = cv2.VideoCapture(video_path)
        fps = cap.get(cv2.CAP_PROP_FPS)
        frame_count = cap.get(cv2.CAP_PROP_FRAME_COUNT)
        codec = int(cap.get(cv2.CAP_PROP_FOURCC))
        cap.release()
        
        # Check for unusual codec/framerate combinations
        if fps < 15 or fps > 60:
            result["metadata_warnings"].append(f"unusual_framerate: {fps}")
        
        result["method"] = "mediapipe_frequency_analysis"
        
    except Exception as e:
        result["metadata_warnings"].append(f"analysis_error: {str(e)}")
        result["method"] = "error"
    
    result["processing_time_ms"] = int((time.time() - start_time) * 1000)
    return result


def main():
    parser = argparse.ArgumentParser(description='Analyze video for deepfakes')
    parser.add_argument('--video', required=True, help='Path to video file')
    parser.add_argument('--mime-type', required=True, help='MIME type of video')
    parser.add_argument('--frames', type=int, default=30, help='Number of frames to sample')
    
    args = parser.parse_args()
    
    if not Path(args.video).exists():
        print(json.dumps({
            "deepfake_score": 0.0,
            "ai_score": 0.0,
            "frames_analyzed": 0,
            "face_confidence": 0.0,
            "metadata_warnings": ["file_not_found"],
            "processing_time_ms": 0,
            "method": "error"
        }))
        sys.exit(1)
    
    result = analyze_video_for_deepfakes(args.video, args.frames)
    print(json.dumps(result))
    sys.exit(0)


if __name__ == '__main__':
    main()
