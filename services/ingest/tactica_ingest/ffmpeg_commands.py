"""CPU ingest pipeline commands — FFmpeg 720p/25fps proxy + full-match hover sprites (NO -frames:v 1 truncation)."""
from __future__ import annotations


def build_proxy_command(input_path: str, output_mp4: str) -> list[str]:
    return [
        "ffmpeg", "-y", "-i", input_path,
        "-vf", "scale=-2:720,fps=25",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
        "-c:a", "aac", "-b:a", "128k",
        "-movflags", "+faststart",
        output_mp4,
    ]


def build_full_match_sprite_command(input_path: str, output_pattern: str = "timeline_sprite_%02d.jpg") -> list[str]:
    return [
        "ffmpeg", "-y", "-i", input_path,
        "-vf", "fps=1/5,scale=160:90,tile=10x10",
        "-q:v", "4",
        output_pattern,
    ]
