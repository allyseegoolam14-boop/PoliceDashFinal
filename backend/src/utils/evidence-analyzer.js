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

const MIME_EXTENSION_MAP = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
  'image/heic': ['.heic'],
  'image/heif': ['.heif'],
  'video/mp4': ['.mp4'],
  'video/quicktime': ['.mov'],
  'video/x-msvideo': ['.avi'],
  'video/x-matroska': ['.mkv'],
  'video/webm': ['.webm'],
  'application/pdf': ['.pdf'],
  'application/msword': ['.doc'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'text/plain': ['.txt'],
};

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

function clampConfidence(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.max(0, Math.min(100, numeric));
}

function normalizeAnalysisScores(analysisResult) {
  return {
    ...analysisResult,
    ai_generation_score:
      analysisResult.ai_generation_score === undefined || analysisResult.ai_generation_score === null
        ? null
        : clampConfidence(analysisResult.ai_generation_score),
    deepfake_score:
      analysisResult.deepfake_score === undefined || analysisResult.deepfake_score === null
        ? null
        : clampConfidence(analysisResult.deepfake_score),
  };
}

function buildFileIntegrityWarnings(filePath, mimeType) {
  const warnings = [];
  const stat = fs.statSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const allowedExtensions = MIME_EXTENSION_MAP[mimeType] || [];
  const basename = path.basename(filePath).toLowerCase();

  if (stat.size <= 0) {
    warnings.push('empty_file');
  }
  if (stat.size > 0 && stat.size < 1024) {
    warnings.push('unusually_small_file');
  }
  if (allowedExtensions.length && ext && !allowedExtensions.includes(ext)) {
    warnings.push('extension_mime_mismatch');
  }
  if (basename.split('.').length > 3) {
    warnings.push('multiple_file_extensions');
  }
  if (/\.(exe|bat|cmd|js|scr)$/i.test(basename)) {
    warnings.push('disguised_executable_pattern');
  }
  if (/^(application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document|text\/plain)$/i.test(mimeType) && stat.size < 5120) {
    warnings.push('document_size_below_expected_range');
  }

  return warnings;
}

function analyzeFileIntegrityHeuristically(filePath, mimeType, extraWarnings = []) {
  const stat = fs.statSync(filePath);
  const metadataWarnings = [
    ...buildFileIntegrityWarnings(filePath, mimeType),
    ...extraWarnings,
  ];

  let confidence = 12;

  if (metadataWarnings.includes('extension_mime_mismatch')) confidence += 24;
  if (metadataWarnings.includes('multiple_file_extensions')) confidence += 18;
  if (metadataWarnings.includes('disguised_executable_pattern')) confidence += 45;
  if (metadataWarnings.includes('unusually_small_file')) confidence += 20;
  if (metadataWarnings.includes('document_size_below_expected_range')) confidence += 16;
  if (metadataWarnings.includes('empty_file')) confidence = 99;
  if (metadataWarnings.includes('pipeline_fallback_used')) confidence += 8;

  confidence = clampConfidence(confidence);

  return {
    type: /^image\//i.test(mimeType)
      ? 'image'
      : /^video\//i.test(mimeType)
        ? 'video'
        : 'document',
    ai_generation_score: confidence,
    deepfake_score: /^video\//i.test(mimeType) ? Math.max(0, confidence - 5) : null,
    metadata_warnings: metadataWarnings,
    file_size_bytes: stat.size,
    model_used: 'integrity_fallback_heuristic',
    processing_time_ms: 0,
  };
}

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
  const normalized = normalizeAnalysisScores(analysisResult);
  const hasDeepfakeScore = normalized.deepfake_score !== undefined && normalized.deepfake_score !== null;
  const hasAiScore = normalized.ai_generation_score !== undefined && normalized.ai_generation_score !== null;

  if (!hasDeepfakeScore && !hasAiScore) {
    return 0;
  }

  if (!hasDeepfakeScore) {
    return Math.round(normalized.ai_generation_score * 100) / 100;
  }

  if (!hasAiScore) {
    return Math.round(normalized.deepfake_score * 100) / 100;
  }

  const score = normalized.deepfake_score * 0.6 + normalized.ai_generation_score * 0.4;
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
    const isImage = /^image\//i.test(mimeType);
    const isVideo = /^video\//i.test(mimeType);

    // Route to appropriate analyzer based on MIME type
    if (isImage) {
      try {
        analysisResult = await analyzeImage(localFilePath, mimeType);
      } catch (error) {
        console.warn(`[EvidenceAnalyzer] Image pipeline failed, falling back to integrity heuristic for ${evidencePath}:`, error.message);
        analysisResult = analyzeFileIntegrityHeuristically(localFilePath, mimeType, ['pipeline_fallback_used']);
      }
    } else if (isVideo) {
      try {
        analysisResult = await analyzeVideo(localFilePath, mimeType);
      } catch (error) {
        console.warn(`[EvidenceAnalyzer] Video pipeline failed, falling back to integrity heuristic for ${evidencePath}:`, error.message);
        analysisResult = analyzeFileIntegrityHeuristically(localFilePath, mimeType, ['pipeline_fallback_used']);
      }
    } else {
      analysisResult = analyzeFileIntegrityHeuristically(localFilePath, mimeType);
    }

    // Calculate confidence score
    const normalizedAnalysis = normalizeAnalysisScores(analysisResult);
    const confidence = calculateAuthenticityConfidence(normalizedAnalysis);
    const status = getStatusFromConfidence(confidence);

    const result = {
      status,
      confidence,
      analysis: {
        ...normalizedAnalysis,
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
    const fallbackWarnings = ['analysis_pipeline_failure', error.message];
    if (localFilePath && fs.existsSync(localFilePath)) {
      try {
        const analysis = analyzeFileIntegrityHeuristically(localFilePath, mimeType, fallbackWarnings);
        const confidence = calculateAuthenticityConfidence(analysis);
        return {
          status: getStatusFromConfidence(confidence),
          confidence,
          analysis: {
            ...analysis,
            timestamp: new Date().toISOString(),
            total_processing_time_ms: Date.now() - startTime,
          },
          flagged: getStatusFromConfidence(confidence) !== 'genuine',
        };
      } catch (fallbackError) {
        console.error(`[EvidenceAnalyzer] Fallback heuristic failed for ${evidencePath}:`, fallbackError);
      }
    }
    return {
      status: 'analysis_failed',
      confidence: 0,
      analysis: {
        error: error.message,
        timestamp: new Date().toISOString(),
        total_processing_time_ms: Date.now() - startTime,
      },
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
