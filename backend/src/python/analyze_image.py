#!/usr/bin/env python3
"""
Image Analysis Module
Detects AI-generated images and extracts metadata warnings
Uses CLIPDrop and PIL metadata analysis
"""

import json
import sys
import argparse
import time
from pathlib import Path

# Try to import required libraries, with graceful fallback
try:
    from PIL import Image
    from PIL.ExifTags import TAGS
    PIL_AVAILABLE = True
except ImportError:
    PIL_AVAILABLE = False
    print("WARNING: PIL not available, metadata analysis skipped", file=sys.stderr)

try:
    import numpy as np
    NUMPY_AVAILABLE = True
except ImportError:
    NUMPY_AVAILABLE = False

# Try to import ML models with fallback
try:
    from transformers import CLIPProcessor, CLIPModel
    import torch
    CLIP_AVAILABLE = True
except ImportError:
    CLIP_AVAILABLE = False
    print("WARNING: Transformers/CLIP not available, using basic heuristics", file=sys.stderr)


def extract_metadata_warnings(image_path):
    """Extract EXIF and metadata warnings from image"""
    warnings = []
    
    if not PIL_AVAILABLE:
        return warnings
    
    try:
        image = Image.open(image_path)
        
        # Check for EXIF data
        exif_data = image.getexif()
        
        if not exif_data:
            warnings.append("missing_exif_data")
        
        # Check for metadata inconsistencies
        if hasattr(image, 'info'):
            # Check for signs of heavy compression
            if image.format == 'JPEG':
                # JPEG analysis
                if hasattr(image, 'quantization'):
                    warnings.append("unusual_compression_table")
            
            # Check for metadata that seems modified
            creation_time = exif_data.get(0x0132) if exif_data else None  # DateTime
            if not creation_time:
                warnings.append("missing_datetime_metadata")
        
        # Check dimensions for anomalies (very small or non-standard)
        width, height = image.size
        aspect_ratio = width / height if height > 0 else 0
        
        # Flag unusual aspect ratios
        if aspect_ratio < 0.3 or aspect_ratio > 3.33:
            warnings.append("unusual_aspect_ratio")
            
    except Exception as e:
        warnings.append(f"metadata_extraction_error: {str(e)}")
    
    return warnings


def analyze_image_with_ai_detection(image_path):
    """Analyze image for AI generation using local models or heuristics"""
    start_time = time.time()
    ai_score = 0.0
    
    try:
        if not PIL_AVAILABLE:
            return {
                "ai_score": 0.0,
                "metadata_warnings": [],
                "processing_time_ms": int((time.time() - start_time) * 1000),
                "method": "unavailable"
            }
        
        image = Image.open(image_path)
        
        # Comprehensive AI-generated image detection
        # (Multi-signal approach for better accuracy)
        
        # Convert to RGB if needed
        if image.mode != 'RGB':
            image = image.convert('RGB')
        
        metadata_warnings = extract_metadata_warnings(image_path)
        
        if NUMPY_AVAILABLE:
            img_array = np.array(image, dtype=np.float32)
            
            # 1. COLOR CHANNEL ANALYSIS (AI often has unnatural color distribution)
            r_channel = img_array[:, :, 0].flatten()
            g_channel = img_array[:, :, 1].flatten()
            b_channel = img_array[:, :, 2].flatten()
            
            # Calculate statistics per channel
            r_std, g_std, b_std = np.std(r_channel), np.std(g_channel), np.std(b_channel)
            r_mean, g_mean, b_mean = np.mean(r_channel), np.mean(g_channel), np.mean(b_channel)
            
            # Check for unnaturally uniform colors
            std_deviation = np.std([r_std, g_std, b_std])
            if std_deviation < 3:  # Very uniform - highly suspicious
                ai_score += 0.35
            elif std_deviation < 8:  # Somewhat uniform - moderately suspicious
                ai_score += 0.15
            
            # 2. FREQUENCY/DETAIL ANALYSIS (AI images often lack natural grain)
            freq_variance = np.var(img_array, axis=2).mean()
            if freq_variance < 50:  # Too uniform/smooth - AI-like
                ai_score += 0.25
            elif freq_variance < 150:  # Moderately smooth
                ai_score += 0.10
            
            # 3. EDGE DETECTION (AI often produces suspicious edge patterns)
            # Simple Sobel-like edge detection
            edges_x = np.abs(img_array[:, :-1, :] - img_array[:, 1:, :]).mean(axis=2)
            edges_y = np.abs(img_array[:-1, :, :] - img_array[1:, :, :]).mean(axis=2)
            edge_density = (edges_x.mean() + edges_y.mean()) / 2
            
            if edge_density < 10:  # Very few natural edges - suspicious
                ai_score += 0.20
            
            # 4. COMPRESSION ANALYSIS (AI images show pattern artifacts)
            # Check for 8x8 block artifacts (JPEG compression)
            if image.format == 'JPEG':
                block_size = 8
                blocks_suspicious = 0
                total_blocks = 0
                
                for y in range(0, img_array.shape[0] - block_size, block_size):
                    for x in range(0, img_array.shape[1] - block_size, block_size):
                        block = img_array[y:y+block_size, x:x+block_size]
                        block_var = np.var(block)
                        total_blocks += 1
                        if block_var < 100:  # Very uniform block
                            blocks_suspicious += 1
                
                if total_blocks > 0:
                    suspicious_ratio = blocks_suspicious / total_blocks
                    if suspicious_ratio > 0.7:
                        ai_score += 0.20
                    elif suspicious_ratio > 0.4:
                        ai_score += 0.10
            
            # 5. COLOR CHANNEL CORRELATION (Natural images have correlated channels)
            correlation_rg = np.corrcoef(r_channel, g_channel)[0, 1]
            correlation_rb = np.corrcoef(r_channel, b_channel)[0, 1]
            correlation_gb = np.corrcoef(g_channel, b_channel)[0, 1]
            
            avg_correlation = (correlation_rg + correlation_rb + correlation_gb) / 3
            if np.isnan(avg_correlation):
                avg_correlation = 0
            
            # Low correlation suggests AI (channels are oddly independent)
            if avg_correlation < 0.3:
                ai_score += 0.15
        
        # Metadata penalties for AI images
        if "missing_exif_data" in metadata_warnings:
            ai_score += 0.20  # Increased from 0.15
        if "missing_datetime_metadata" in metadata_warnings:
            ai_score += 0.15  # Increased from 0.10
        if "unusual_compression_table" in metadata_warnings:
            ai_score += 0.10
        
        # CLIP-based AI detection
        if CLIP_AVAILABLE:
            try:
                model = CLIPModel.from_pretrained("openai/clip-vit-base-patch32")
                processor = CLIPProcessor.from_pretrained("openai/clip-vit-base-patch32")
                
                # Prepare image
                inputs = processor(images=image, return_tensors="pt")
                
                # Text prompts for classification
                text_inputs = processor(text=["a real photograph", "an AI generated image", "a fabricated image", "a genuine photo"], return_tensors="pt", padding=True, truncation=True)
                
                # Get features
                with torch.no_grad():
                    image_features = model.get_image_features(**inputs)
                    text_features = model.get_text_features(**text_inputs)
                
                # Compute similarities
                similarities = (image_features @ text_features.T).softmax(dim=-1)
                
                # AI score based on similarity to AI-generated prompts
                ai_similarity = (similarities[0][1] + similarities[0][2]) / 2  # AI generated + fabricated
                real_similarity = (similarities[0][0] + similarities[0][3]) / 2  # real + genuine
                
                clip_score = ai_similarity / (ai_similarity + real_similarity) * 100
                ai_score = (ai_score * 100 + clip_score) / 2  # Average with heuristic score
                
            except Exception as e:
                print(f"CLIP analysis failed: {e}", file=sys.stderr)
        
        # Normalize score to 0-100
        ai_score = min(100, ai_score)
        
        result = {
            "ai_score": round(ai_score, 2),
            "metadata_warnings": metadata_warnings,
            "processing_time_ms": int((time.time() - start_time) * 1000),
            "method": "multi_signal_heuristic"
        }
        
        
    except Exception as e:
        result = {
            "ai_score": 0.0,
            "metadata_warnings": [f"analysis_error: {str(e)}"],
            "processing_time_ms": int((time.time() - start_time) * 1000),
            "method": "error"
        }
    
    return result


def main():
    parser = argparse.ArgumentParser(description='Analyze image for AI generation and metadata')
    parser.add_argument('--image', required=True, help='Path to image file')
    parser.add_argument('--mime-type', required=True, help='MIME type of image')
    
    args = parser.parse_args()
    
    if not Path(args.image).exists():
        print(json.dumps({
            "ai_score": 0.0,
            "metadata_warnings": ["file_not_found"],
            "processing_time_ms": 0,
            "method": "error"
        }))
        sys.exit(1)
    
    result = analyze_image_with_ai_detection(args.image)
    print(json.dumps(result))
    sys.exit(0)


if __name__ == '__main__':
    main()
