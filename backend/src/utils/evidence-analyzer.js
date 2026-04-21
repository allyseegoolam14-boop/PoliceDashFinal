/**
 * Evidence Authenticity Analyzer
 * Detects deepfakes, AI-generated images, and analyzes evidence authenticity
 * Uses local ML models (MediaPipe + OpenCV) for privacy-preserving analysis
 */

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const axios = require('axios');
const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_KEY
);

// Confidence thresholds
const CONFIDENCE_THRESHOLDS = {
  GENUINE_MAX: 40,           // 0-40: Likely genuine (stricter)
  SUSPICIOUS_MIN: 40,        // 40-65: Suspicious
  SUSPICIOUS_MAX: 65,
  FABRICATED_MIN: 65         // 65-100: Likely fabricated (catch more AI)
};

const getStatusFromConfidence = (confidence) => {
  if (confidence < CONFIDENCE_THRESHOLDS.SUSPICIOUS_MIN) {
    return 'genuine';
  }
  if (confidence <= CONFIDENCE_THRESHOLDS.SUSPICIOUS_MAX) {
    return 'suspicious';
  }
  return 'likely_fabricated';
};

/**
 * Downloads evidence file from Supabase Storage to temporary location
 */
async function downloadEvidenceFile(evidencePath) {
  try {
    const storageBucket = process.env.SUPABASE_STORAGE_BUCKET || 'complaint-evidence';
    const { data, error } = await supabase.storage
      .from(storageBucket)
      .download(evidencePath);

    if (error) {
      throw new Error(`Failed to download evidence: ${error.message}`);
    }

    // Write to temporary file
    const tempDir = path.join(process.cwd(), '.tmp', 'evidence-analysis');
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    const tempFilePath = path.join(tempDir, `${Date.now()}-${path.basename(evidencePath)}`);
    const buffer = await data.arrayBuffer();
    fs.writeFileSync(tempFilePath, Buffer.from(buffer));

    return tempFilePath;
  } catch (error) {
    console.error(`[EvidenceAnalyzer] Download failed for ${evidencePath}:`, error);
    throw error;
  }
}

/**
 * Analyzes an image for AI generation and metadata anomalies
 */
async function analyzeImage(filePath, mimeType) {
  return new Promise((resolve, reject) => {
    const pythonScript = path.join(__dirname, '../python', 'analyze_image.py');

    const args = [
      pythonScript,
      '--image', filePath,
      '--mime-type', mimeType
    ];

    const pythonExecutable = process.env.PYTHON || 'python';
    const python = spawn(pythonExecutable, args, {
      stdio: ['pipe', 'pipe', 'pipe'],
      timeout: 120000 // 2 minute timeout for image analysis
    });

    let stdout = '';
    let stderr = '';

    python.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    python.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    python.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`Image analysis failed: ${stderr}`));
        return;
      }

      try {
        const result = JSON.parse(stdout);
        resolve({
          type: 'image',
          ai_generation_score: result.ai_score || 0,
          deepfake_score: null, // Image-only analysis should not be combined with deepfake score
          metadata_warnings: result.metadata_warnings || [],
          model_used: 'CLIPDrop+ImageMetadata',
          processing_time_ms: result.processing_time_ms || 0
        });
      } catch (error) {
        reject(new Error(`Failed to parse image analysis result: ${error.message}`));
      }
    });

    python.on('error', (error) => {
      reject(new Error(`Image analysis process error: ${error.message}`));
    });
  });
}

/**
 * Analyzes a video for deepfakes
 */
async function analyzeVideo(filePath, mimeType) {
  return new Promise((resolve, reject) => {
    const pythonScript = path.join(__dirname, '../python', 'analyze_video.py');

    const args = [
      pythonScript,
      '--video', filePath,
      '--mime-type', mimeType,
      '--frames', '30' // Sample 30 frames for analysis
    ];

    const pythonExecutable = process.env.PYTHON || 'python';
    const python = spawn(pythonExecutable, args, {
      stdio: ['pipe', 'pipe', 'pipe'],
      timeout: 300000 // 5 minute timeout for video analysis
    });

    let stdout = '';
    let stderr = '';

    python.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    python.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    python.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`Video analysis failed: ${stderr}`));
        return;
      }

      try {
        const result = JSON.parse(stdout);
        resolve({
          type: 'video',
          deepfake_score: result.deepfake_score || 0,
          ai_generation_score: result.ai_score || 0,
          frame_samples_analyzed: result.frames_analyzed || 0,
          face_detection_confidence: result.face_confidence || 0,
          metadata_warnings: result.metadata_warnings || [],
          model_used: 'MediaPipe+FaceForensics',
          processing_time_ms: result.processing_time_ms || 0
        });
      } catch (error) {
        reject(new Error(`Failed to parse video analysis result: ${error.message}`));
      }
    });

    python.on('error', (error) => {
      reject(new Error(`Video analysis process error: ${error.message}`));
    });
  });
}

/**
 * Calculates combined authenticity confidence (0-100 scale)
 * Weights deepfake detection more heavily than AI generation for overall assessment
 */
function calculateAuthenticityConfidence(analysisResult) {
  const hasDeepfakeScore = analysisResult.deepfake_score !== undefined && analysisResult.deepfake_score !== null;
  const hasAiScore = analysisResult.ai_generation_score !== undefined && analysisResult.ai_generation_score !== null;

  if (!hasDeepfakeScore && !hasAiScore) {
    return 0;
  }

  if (!hasDeepfakeScore) {
    return Math.round(analysisResult.ai_generation_score * 100) / 100;
  }

  if (!hasAiScore) {
    return Math.round(analysisResult.deepfake_score * 100) / 100;
  }

  const score = analysisResult.deepfake_score * 0.6 + analysisResult.ai_generation_score * 0.4;
  return Math.round(score * 100) / 100;
}

/**
 * Main analysis function for a single evidence file
 */
async function analyzeEvidence(evidencePath, mimeType) {
  const startTime = Date.now();
  let localFilePath = null;

  try {
    console.log(`[EvidenceAnalyzer] Starting analysis for: ${evidencePath}`);

    // Download file from Supabase
    localFilePath = await downloadEvidenceFile(evidencePath);

    let analysisResult;

    // Route to appropriate analyzer based on MIME type
    if (mimeType.startsWith('image/')) {
      analysisResult = await analyzeImage(localFilePath, mimeType);
    } else if (mimeType.startsWith('video/')) {
      analysisResult = await analyzeVideo(localFilePath, mimeType);
    } else {
      throw new Error(`Unsupported MIME type for analysis: ${mimeType}`);
    }

    // Calculate confidence score
    const confidence = calculateAuthenticityConfidence(analysisResult);
    const status = getStatusFromConfidence(confidence);

    const result = {
      status,
      confidence,
      analysis: {
        ...analysisResult,
        timestamp: new Date().toISOString(),
        total_processing_time_ms: Date.now() - startTime
      },
      flagged: status !== 'genuine'
    };

    console.log(
      `[EvidenceAnalyzer] Analysis complete: ${evidencePath} -> Status: ${status}, Confidence: ${confidence}`
    );

    return result;
  } catch (error) {
    console.error(`[EvidenceAnalyzer] Analysis failed for ${evidencePath}:`, error);
    return {
      status: 'analysis_failed',
      confidence: 0,
      error: error.message,
      flagged: false
    };
  } finally {
    // Cleanup temporary file
    if (localFilePath && fs.existsSync(localFilePath)) {
      try {
        fs.unlinkSync(localFilePath);
      } catch (error) {
        console.warn(`[EvidenceAnalyzer] Failed to cleanup temp file: ${localFilePath}`, error);
      }
    }
  }
}

/**
 * Batch analyze multiple evidence files
 */
async function analyzeEvidenceBatch(evidenceItems) {
  const results = [];

  for (const item of evidenceItems) {
    const result = await analyzeEvidence(item.path, item.mimeType);
    results.push({
      index: item.index,
      path: item.path,
      ...result
    });
  }

  return results;
}

module.exports = {
  analyzeEvidence,
  analyzeEvidenceBatch,
  CONFIDENCE_THRESHOLDS,
  getStatusFromConfidence,
  calculateAuthenticityConfidence
};
