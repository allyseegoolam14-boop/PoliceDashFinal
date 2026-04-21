#!/usr/bin/env python3
"""Raspberry Pi near-live uploader for PoliceDash streaming API.

Flow:
1. Create stream session via /api/streaming/init
2. Capture camera into short segments using ffmpeg
3. Upload each segment with retry/backoff
4. Send heartbeat when idle
5. Finalize stream on shutdown
"""

import argparse
import glob
import os
import signal
import subprocess
import sys
import tempfile
import time
from typing import Dict, Optional

import requests


SHUTTING_DOWN = False


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Raspberry Pi near-live uploader")
    parser.add_argument("--base-url", required=True, help="API base URL, e.g. http://192.168.1.20:3001/api")
    parser.add_argument("--token", required=True, help="JWT token for officer/admin auth")
    parser.add_argument("--device-id", required=True, help="Unique bodycam device id")
    parser.add_argument("--incident-id", default="", help="Optional incident UUID")
    parser.add_argument("--notes", default="", help="Optional stream notes")

    parser.add_argument("--input", default="/dev/video0", help="ffmpeg input (default: /dev/video0)")
    parser.add_argument("--segment-seconds", type=int, default=4, help="Segment duration in seconds")
    parser.add_argument("--fps", type=int, default=20, help="Capture frames per second")
    parser.add_argument("--width", type=int, default=1280, help="Capture width")
    parser.add_argument("--height", type=int, default=720, help="Capture height")
    parser.add_argument("--video-bitrate", default="1800k", help="Target video bitrate")

    parser.add_argument("--heartbeat-interval", type=int, default=10, help="Heartbeat interval in seconds")
    parser.add_argument("--max-retries", type=int, default=5, help="Retries per segment upload")
    parser.add_argument("--retry-initial-delay", type=float, default=1.0, help="Initial retry delay in seconds")
    parser.add_argument("--poll-interval", type=float, default=0.35, help="Segment directory poll interval")
    return parser.parse_args()


def on_shutdown(signum, frame):
    del signum, frame
    global SHUTTING_DOWN
    SHUTTING_DOWN = True


def auth_headers(token: str) -> Dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def start_stream(args: argparse.Namespace) -> Dict:
    payload = {
        "device_id": args.device_id,
        "incident_id": args.incident_id or None,
        "notes": args.notes or None,
    }
    resp = requests.post(
        f"{args.base_url.rstrip('/')}/streaming/init",
        json=payload,
        headers=auth_headers(args.token),
        timeout=20,
    )
    resp.raise_for_status()
    return resp.json()


def send_heartbeat(args: argparse.Namespace, stream_id: str):
    resp = requests.post(
        f"{args.base_url.rstrip('/')}/streaming/{stream_id}/heartbeat",
        headers=auth_headers(args.token),
        timeout=15,
    )
    resp.raise_for_status()


def upload_segment_with_retry(
    args: argparse.Namespace,
    stream_id: str,
    sequence_index: int,
    segment_path: str,
) -> bool:
    delay = args.retry_initial_delay

    for attempt in range(1, args.max_retries + 1):
        try:
            with open(segment_path, "rb") as segment_file:
                files = {
                    "segment": (
                        os.path.basename(segment_path),
                        segment_file,
                        "video/mp2t",
                    )
                }
                data = {
                    "sequence_index": str(sequence_index),
                    "duration_ms": str(args.segment_seconds * 1000),
                    "heartbeat": "true",
                }
                resp = requests.post(
                    f"{args.base_url.rstrip('/')}/streaming/{stream_id}/segment",
                    headers=auth_headers(args.token),
                    data=data,
                    files=files,
                    timeout=35,
                )
                resp.raise_for_status()
            return True
        except Exception as exc:
            print(
                f"[WARN] Segment {sequence_index} upload attempt {attempt}/{args.max_retries} failed: {exc}",
                flush=True,
            )
            if attempt == args.max_retries:
                return False
            time.sleep(delay)
            delay = min(delay * 2.0, 15.0)

    return False


def finalize_stream(args: argparse.Namespace, stream_id: str):
    try:
        resp = requests.post(
            f"{args.base_url.rstrip('/')}/streaming/{stream_id}/finalize",
            headers=auth_headers(args.token),
            timeout=20,
        )
        resp.raise_for_status()
        print(f"[INFO] Finalized stream {stream_id}", flush=True)
    except Exception as exc:
        print(f"[WARN] Failed to finalize stream {stream_id}: {exc}", flush=True)


def launch_ffmpeg(args: argparse.Namespace, segment_dir: str) -> subprocess.Popen:
    segment_pattern = os.path.join(segment_dir, "%08d.ts")
    ffmpeg_cmd = [
        "ffmpeg",
        "-hide_banner",
        "-loglevel",
        "error",
        "-f",
        "v4l2",
        "-framerate",
        str(args.fps),
        "-video_size",
        f"{args.width}x{args.height}",
        "-i",
        args.input,
        "-an",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-tune",
        "zerolatency",
        "-b:v",
        args.video_bitrate,
        "-pix_fmt",
        "yuv420p",
        "-f",
        "segment",
        "-segment_time",
        str(args.segment_seconds),
        "-reset_timestamps",
        "1",
        "-segment_format",
        "mpegts",
        segment_pattern,
    ]
    print("[INFO] Starting ffmpeg capture", flush=True)
    return subprocess.Popen(ffmpeg_cmd)


def segment_file_ready(path: str, cache: Dict[str, int]) -> bool:
    current_size = os.path.getsize(path)
    previous_size = cache.get(path)
    cache[path] = current_size
    return previous_size is not None and previous_size == current_size and current_size > 0


def segment_index(path: str) -> Optional[int]:
    name = os.path.splitext(os.path.basename(path))[0]
    try:
        return int(name)
    except ValueError:
        return None


def run_uploader(args: argparse.Namespace) -> int:
    stream = start_stream(args)
    stream_id = stream["id"]
    print(f"[INFO] Stream initialized: {stream_id}", flush=True)

    with tempfile.TemporaryDirectory(prefix="policedash_segments_") as segment_dir:
        ffmpeg_proc = launch_ffmpeg(args, segment_dir)
        uploaded = set()
        size_cache: Dict[str, int] = {}
        last_heartbeat = time.time()

        try:
            while not SHUTTING_DOWN:
                if ffmpeg_proc.poll() is not None:
                    print("[ERROR] ffmpeg process exited unexpectedly", flush=True)
                    break

                candidate_files = sorted(glob.glob(os.path.join(segment_dir, "*.ts")))
                for path in candidate_files:
                    idx = segment_index(path)
                    if idx is None or idx in uploaded:
                        continue

                    if not segment_file_ready(path, size_cache):
                        continue

                    success = upload_segment_with_retry(args, stream_id, idx, path)
                    if success:
                        uploaded.add(idx)
                        print(f"[INFO] Uploaded segment #{idx}", flush=True)
                        try:
                            os.remove(path)
                        except OSError:
                            pass
                    else:
                        print(f"[ERROR] Segment #{idx} failed after retries", flush=True)

                now = time.time()
                if now - last_heartbeat >= args.heartbeat_interval:
                    try:
                        send_heartbeat(args, stream_id)
                        last_heartbeat = now
                        print("[INFO] Heartbeat sent", flush=True)
                    except Exception as exc:
                        print(f"[WARN] Heartbeat failed: {exc}", flush=True)

                time.sleep(args.poll_interval)
        finally:
            if ffmpeg_proc.poll() is None:
                ffmpeg_proc.terminate()
                try:
                    ffmpeg_proc.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    ffmpeg_proc.kill()

            finalize_stream(args, stream_id)

    return 0


def main() -> int:
    signal.signal(signal.SIGINT, on_shutdown)
    signal.signal(signal.SIGTERM, on_shutdown)

    args = parse_args()

    try:
        return run_uploader(args)
    except requests.HTTPError as exc:
        print(f"[ERROR] HTTP error: {exc}", flush=True)
        if exc.response is not None:
            print(f"[ERROR] Response body: {exc.response.text}", flush=True)
        return 1
    except Exception as exc:
        print(f"[ERROR] Fatal uploader error: {exc}", flush=True)
        return 1


if __name__ == "__main__":
    sys.exit(main())
